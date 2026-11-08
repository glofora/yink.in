<?php

namespace App\Http\Controllers;

use App\Models\Link;
use App\Services\QrCodeService;
use App\Services\UrlValidator;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LinkController extends Controller
{
    public function __construct(
        protected QrCodeService $qrCodeService
    ) {}

    /**
     * Display a listing of the user's links.
     */
    public function index(Request $request): InertiaResponse
    {
        $user = $request->user();
        $search = trim((string) $request->input('search', ''));
        $status = (string) $request->input('status', 'all');
        $sort = (string) $request->input('sort', 'newest');
        $perPage = (int) $request->input('per_page', 10);

        if (! in_array($perPage, [10, 25, 50, 100], true)) {
            $perPage = 10;
        }

        $query = $user->links();

        // Search across title, slug, code, and original url
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('short_code', 'like', "%{$search}%")
                    ->orWhere('custom_slug', 'like', "%{$search}%")
                    ->orWhere('original_url', 'like', "%{$search}%");
            });
        }

        // Status Filter
        if ($status === 'active') {
            $query->where('is_active', true)->where(function ($q) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            });
        } elseif ($status === 'paused') {
            $query->where('is_active', false);
        } elseif ($status === 'expired') {
            $query->whereNotNull('expires_at')->where('expires_at', '<=', now());
        }

        // Sorting
        switch ($sort) {
            case 'oldest':
                $query->orderBy('created_at', 'asc');
                break;
            case 'most_clicks':
                $query->orderByDesc('total_clicks')->orderByDesc('created_at');
                break;
            case 'least_clicks':
                $query->orderBy('total_clicks', 'asc')->orderByDesc('created_at');
                break;
            case 'title_asc':
                $query->orderBy('title', 'asc');
                break;
            case 'title_desc':
                $query->orderBy('title', 'desc');
                break;
            case 'newest':
            default:
                $query->orderByDesc('created_at');
                break;
        }

        $links = $query->paginate($perPage)->withQueryString();

        // Calculate aggregate statistics & tab counts for dashboard
        $totalLinks = $user->links()->count();
        $totalClicks = (int) $user->links()->sum('total_clicks');
        $activeLinks = $user->links()->where('is_active', true)->where(function ($q) {
            $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
        })->count();
        $pausedLinks = $user->links()->where('is_active', false)->count();
        $expiredLinks = $user->links()->whereNotNull('expires_at')->where('expires_at', '<=', now())->count();

        return Inertia::render('dashboard', [
            'links' => $links,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'sort' => $sort,
                'per_page' => $perPage,
            ],
            'counts' => [
                'all' => $totalLinks,
                'active' => $activeLinks,
                'paused' => $pausedLinks,
                'expired' => $expiredLinks,
            ],
            'stats' => [
                'total_links' => $totalLinks,
                'total_clicks' => $totalClicks,
                'active_links' => $activeLinks,
            ],
            'user_limits' => $user->checkLinkCreationLimit(),
        ]);
    }

    /**
     * Store a newly created short link.
     */
    public function store(Request $request): RedirectResponse
    {
        $limitCheck = $request->user()->checkLinkCreationLimit();
        if (! $limitCheck['can_create']) {
            throw ValidationException::withMessages([
                'original_url' => $limitCheck['error'],
            ]);
        }

        $validated = $request->validate([
            'original_url' => ['required', 'string', 'url', 'max:2048'],
            'title' => ['nullable', 'string', 'max:255'],
            'custom_slug' => ['nullable', 'string', 'max:60', 'regex:/^[a-zA-Z0-9_-]+$/', 'unique:links,custom_slug', 'unique:links,short_code'],
            'expires_at' => ['nullable', 'date', 'after:now'],
        ]);

        if (! UrlValidator::isSafeUrl($validated['original_url'])) {
            throw ValidationException::withMessages([
                'original_url' => 'The provided URL points to a private, loopback, or reserved network and cannot be shortened.',
            ]);
        }

        if (! empty($validated['custom_slug'])) {
            if (UrlValidator::isReservedSlug($validated['custom_slug'])) {
                throw ValidationException::withMessages([
                    'custom_slug' => 'This custom slug is a reserved system keyword. Please choose a different one.',
                ]);
            }
        }

        $shortCode = self::generateUniqueShortCode();

        $link = $request->user()->links()->create([
            'original_url' => $validated['original_url'],
            'title' => $validated['title'] ?: self::guessTitle($validated['original_url']),
            'short_code' => $shortCode,
            'custom_slug' => ! empty($validated['custom_slug']) ? trim($validated['custom_slug']) : null,
            'expires_at' => ! empty($validated['expires_at']) ? Carbon::parse($validated['expires_at']) : null,
            'is_active' => true,
            'total_clicks' => 0,
        ]);

        return back()->with('success', 'Short link created successfully!')->with('new_link_id', $link->id);
    }

    /**
     * Update the specified link.
     */
    public function update(Request $request, Link $link): RedirectResponse
    {
        $this->authorizeLink($request, $link);

        $validated = $request->validate([
            'original_url' => ['required', 'string', 'url', 'max:2048'],
            'title' => ['nullable', 'string', 'max:255'],
            'custom_slug' => [
                'nullable',
                'string',
                'max:60',
                'regex:/^[a-zA-Z0-9_-]+$/',
                Rule::unique('links', 'custom_slug')->ignore($link->id),
                Rule::unique('links', 'short_code')->ignore($link->id),
            ],
            'expires_at' => ['nullable', 'date'],
            'is_active' => ['required', 'boolean'],
        ]);

        if (! UrlValidator::isSafeUrl($validated['original_url'])) {
            throw ValidationException::withMessages([
                'original_url' => 'The provided URL points to a private or reserved network.',
            ]);
        }

        if (! empty($validated['custom_slug']) && $validated['custom_slug'] !== $link->custom_slug) {
            if (UrlValidator::isReservedSlug($validated['custom_slug'])) {
                throw ValidationException::withMessages([
                    'custom_slug' => 'This custom slug is a reserved system keyword.',
                ]);
            }
        }

        // Invalidate old cache entries
        $this->clearLinkCache($link);

        $link->update([
            'original_url' => $validated['original_url'],
            'title' => $validated['title'] ?: $link->title,
            'custom_slug' => ! empty($validated['custom_slug']) ? trim($validated['custom_slug']) : null,
            'expires_at' => ! empty($validated['expires_at']) ? Carbon::parse($validated['expires_at']) : null,
            'is_active' => (bool) $validated['is_active'],
        ]);

        // Invalidate new cache entries if slug changed
        $this->clearLinkCache($link);

        return back()->with('success', 'Link updated successfully!');
    }

    /**
     * Toggle link active status.
     */
    public function toggle(Request $request, Link $link): RedirectResponse
    {
        $this->authorizeLink($request, $link);

        $this->clearLinkCache($link);
        $link->is_active = ! $link->is_active;
        $link->save();
        $this->clearLinkCache($link);

        return back()->with('success', 'Link status updated.');
    }

    /**
     * Remove the specified link.
     */
    public function destroy(Request $request, Link $link): RedirectResponse
    {
        $this->authorizeLink($request, $link);

        $this->clearLinkCache($link);
        $link->delete();

        return back()->with('success', 'Link removed successfully.');
    }

    /**
     * Debounced slug availability checker.
     */
    public function checkSlug(Request $request): JsonResponse
    {
        $slug = trim((string) $request->query('slug', ''));
        $ignoreId = $request->query('ignore_id');

        if ($slug === '') {
            return response()->json(['available' => false, 'message' => 'Slug cannot be empty.']);
        }

        if (! preg_match('/^[a-zA-Z0-9_-]+$/', $slug)) {
            return response()->json([
                'available' => false,
                'message' => 'Slug can only contain alphanumeric characters, underscores, and dashes.',
            ]);
        }

        if (UrlValidator::isReservedSlug($slug)) {
            return response()->json([
                'available' => false,
                'message' => 'This is a reserved system keyword.',
            ]);
        }

        $exists = Link::where(function ($q) use ($slug) {
            $q->where('custom_slug', $slug)
                ->orWhere('short_code', $slug);
        })->when($ignoreId, function ($q) use ($ignoreId) {
            $q->where('id', '!=', $ignoreId);
        })->exists();

        if ($exists) {
            return response()->json(['available' => false, 'message' => 'Slug is already taken.']);
        }

        return response()->json(['available' => true, 'message' => 'Slug is available!']);
    }

    /**
     * Download QR code as SVG or PNG.
     */
    public function downloadQr(Request $request, Link $link): Response|StreamedResponse
    {
        $this->authorizeLink($request, $link);

        $format = strtolower((string) $request->query('format', 'svg'));
        $size = max(100, min(1000, (int) $request->query('size', 400)));
        $url = $link->short_url;
        $filename = ($link->custom_slug ?: $link->short_code).'-qr.'.($format === 'png' ? 'png' : 'svg');

        if ($format === 'png') {
            $png = $this->qrCodeService->generatePng($url, $size);

            return response($png, 200, [
                'Content-Type' => 'image/png',
                'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            ]);
        }

        $svg = $this->qrCodeService->generateSvg($url, $size);

        return response($svg, 200, [
            'Content-Type' => 'image/svg+xml',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }

    /**
     * Generate unique 6-character Base62 code.
     */
    public static function generateUniqueShortCode(): string
    {
        $chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
        $maxIndex = strlen($chars) - 1;

        do {
            $code = '';
            for ($i = 0; $i < 6; $i++) {
                $code .= $chars[random_int(0, $maxIndex)];
            }
        } while (
            Link::where('short_code', $code)->orWhere('custom_slug', $code)->exists()
            || UrlValidator::isReservedSlug($code)
        );

        return $code;
    }

    /**
     * Clear cached entries for this link.
     */
    protected function clearLinkCache(Link $link): void
    {
        $keys = [
            "link:resolve:{$link->short_code}",
        ];

        if ($link->custom_slug) {
            $keys[] = "link:resolve:{$link->custom_slug}";
        }

        foreach ($keys as $key) {
            try {
                Cache::store('redis')->forget($key);
            } catch (\Throwable) {
                Cache::forget($key);
            }
        }
    }

    /**
     * Guess a clean default title from the URL.
     */
    public static function guessTitle(string $url): string
    {
        $host = parse_url($url, PHP_URL_HOST);
        $path = parse_url($url, PHP_URL_PATH);

        if ($host) {
            $cleanHost = preg_replace('/^www\./', '', $host);
            if ($path && $path !== '/') {
                return $cleanHost.substr($path, 0, 30);
            }

            return ucfirst($cleanHost);
        }

        return 'Short Link';
    }

    protected function authorizeLink(Request $request, Link $link): void
    {
        if ($link->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized action on this link.');
        }
    }
}
