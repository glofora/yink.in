<?php

namespace App\Http\Controllers;

use App\Models\Click;
use App\Models\Link;
use App\Models\Tag;
use App\Models\User;
use App\Services\OpenGraphService;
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
        $tagFilter = trim((string) $request->input('tag', ''));
        $sort = (string) $request->input('sort', 'newest');
        $perPage = (int) $request->input('per_page', 10);
        $datePreset = (string) $request->input('date_preset', '');
        $dateFrom = (string) $request->input('date_from', '');
        $dateTo = (string) $request->input('date_to', '');

        if (! in_array($perPage, [10, 25, 50, 100], true)) {
            $perPage = 10;
        }

        $baseQuery = $user->links();

        // Search across title, slug, code, original url, and tags
        if ($search !== '') {
            $baseQuery->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('short_code', 'like', "%{$search}%")
                    ->orWhere('custom_slug', 'like', "%{$search}%")
                    ->orWhere('original_url', 'like', "%{$search}%")
                    ->orWhereHas('tags', function ($tq) use ($search) {
                        $tq->where('name', 'like', "%{$search}%");
                    });
            });
        }

        // Tag Filter
        if ($tagFilter !== '') {
            $baseQuery->whereHas('tags', function ($tq) use ($tagFilter) {
                $tq->where('name', $tagFilter);
            });
        }

        // Status Filter
        if ($status === 'active') {
            $baseQuery->where('is_active', true)->where(function ($q) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            });
        } elseif ($status === 'paused') {
            $baseQuery->where('is_active', false);
        } elseif ($status === 'expired') {
            $baseQuery->whereNotNull('expires_at')->where('expires_at', '<=', now());
        }

        // Date Filter
        if ($datePreset !== '') {
            match ($datePreset) {
                'last_hour' => $baseQuery->where('links.created_at', '>=', now()->subHour()),
                'today' => $baseQuery->where('links.created_at', '>=', now()->startOfDay()),
                '7d' => $baseQuery->where('links.created_at', '>=', now()->subDays(7)->startOfDay()),
                '30d' => $baseQuery->where('links.created_at', '>=', now()->subDays(30)->startOfDay()),
                '60d' => $baseQuery->where('links.created_at', '>=', now()->subDays(60)->startOfDay()),
                '90d' => $baseQuery->where('links.created_at', '>=', now()->subDays(90)->startOfDay()),
                'custom' => null,
                default => null,
            };
        }

        if ($datePreset === 'custom' || ($datePreset === '' && ($dateFrom !== '' || $dateTo !== ''))) {
            if ($dateFrom !== '') {
                try {
                    $baseQuery->where('links.created_at', '>=', \Illuminate\Support\Carbon::parse($dateFrom)->startOfDay());
                } catch (\Throwable $e) {
                }
            }
            if ($dateTo !== '') {
                try {
                    $baseQuery->where('links.created_at', '<=', \Illuminate\Support\Carbon::parse($dateTo)->endOfDay());
                } catch (\Throwable $e) {
                }
            }
        }

        // Calculate dynamic filtered statistics based on active filters
        $filteredTotalLinks = (int) (clone $baseQuery)->count();
        $filteredTotalClicks = (int) (clone $baseQuery)->sum('total_clicks');
        $filteredUniqueVisitors = 0;

        if ($filteredTotalLinks > 0) {
            $filteredUniqueVisitors = (int) Click::whereIn(
                'link_id',
                (clone $baseQuery)->select('links.id')
            )->distinct('ip_hash')->count('ip_hash');
        }

        $query = (clone $baseQuery)->with('tags');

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

        $userTags = $user->tags()
            ->withCount('links')
            ->orderByDesc('links_count')
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('links', [
            'links' => $links,
            'user_tags' => $userTags,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'tag' => $tagFilter,
                'sort' => $sort,
                'per_page' => $perPage,
                'date_preset' => $datePreset,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
            'counts' => [
                'all' => $totalLinks,
                'active' => $activeLinks,
                'paused' => $pausedLinks,
                'expired' => $expiredLinks,
            ],
            'stats' => [
                'total_links' => $filteredTotalLinks,
                'total_clicks' => $filteredTotalClicks,
                'unique_visitors' => $filteredUniqueVisitors,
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
            'title' => ['nullable', 'string', 'max:1000'],
            'custom_slug' => ['nullable', 'string', 'max:60', 'regex:/^[a-zA-Z0-9_-]+$/', 'unique:links,custom_slug', 'unique:links,short_code'],
            'expires_at' => ['nullable', 'date', 'after:now'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
            'generate_qr' => ['nullable', 'boolean'],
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

        // Extract Open Graph metadata (image & full meta title) from the destination URL
        $meta = OpenGraphService::extractMetadata($validated['original_url']);
        $givenTitle = trim((string) ($validated['title'] ?? ''));
        $title = $givenTitle !== ''
            ? $givenTitle
            : (! empty($meta['title']) ? $meta['title'] : self::guessTitle($validated['original_url']));

        $hasQr = $request->boolean('generate_qr', false);

        $link = $request->user()->links()->create([
            'original_url' => $validated['original_url'],
            'title' => $title,
            'og_image_url' => $meta['image'] ?? null,
            'short_code' => $shortCode,
            'custom_slug' => ! empty($validated['custom_slug']) ? trim($validated['custom_slug']) : null,
            'expires_at' => ! empty($validated['expires_at']) ? Carbon::parse($validated['expires_at']) : null,
            'is_active' => true,
            'has_qr' => $hasQr,
            'total_clicks' => 0,
        ]);

        self::syncTagsForLink($link, $request->user(), $request->input('tags'));

        return back()->with('success', 'Short link created successfully!')
            ->with('new_link_id', $link->id)
            ->with('created_link', $link->load('tags'));
    }

    /**
     * Update the specified link.
     */
    public function update(Request $request, Link $link): RedirectResponse
    {
        $this->authorizeLink($request, $link);

        $validated = $request->validate([
            'original_url' => ['required', 'string', 'url', 'max:2048'],
            'title' => ['nullable', 'string', 'max:1000'],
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
            'has_qr' => ['nullable', 'boolean'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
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

        $ogImageUrl = $link->og_image_url;
        $fetchedMetaTitle = null;
        $givenTitle = trim((string) ($validated['title'] ?? ''));

        if ($validated['original_url'] !== $link->original_url || $givenTitle === '') {
            $meta = OpenGraphService::extractMetadata($validated['original_url']);
            if ($validated['original_url'] !== $link->original_url) {
                $ogImageUrl = $meta['image'] ?? null;
            }
            $fetchedMetaTitle = $meta['title'] ?? null;
        }

        $link->update([
            'original_url' => $validated['original_url'],
            'title' => $givenTitle !== '' ? $givenTitle : ($fetchedMetaTitle ?: $link->title),
            'og_image_url' => $ogImageUrl,
            'custom_slug' => ! empty($validated['custom_slug']) ? trim($validated['custom_slug']) : null,
            'expires_at' => ! empty($validated['expires_at']) ? Carbon::parse($validated['expires_at']) : null,
            'is_active' => (bool) $validated['is_active'],
            'has_qr' => array_key_exists('has_qr', $validated) ? (bool) $validated['has_qr'] : $link->has_qr,
        ]);

        self::syncTagsForLink($link, $request->user(), $request->input('tags'));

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
        $disposition = $request->boolean('download')
            ? "attachment; filename=\"{$filename}\""
            : "inline; filename=\"{$filename}\"";

        if ($format === 'png') {
            $png = $this->qrCodeService->generatePng($url, $size);

            return response($png, 200, [
                'Content-Type' => 'image/png',
                'Content-Disposition' => $disposition,
                'Cache-Control' => 'public, max-age=86400',
            ]);
        }

        $svg = $this->qrCodeService->generateSvg($url, $size);

        return response($svg, 200, [
            'Content-Type' => 'image/svg+xml',
            'Content-Disposition' => $disposition,
            'Cache-Control' => 'public, max-age=86400',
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

    /**
     * Extract the domain host as a tag name from a URL.
     * e.g. https://uaevartha.com/... -> uaevartha.com
     *      https://english.uaevartha.com/... -> english.uaevartha.com
     */
    public static function extractDomainTag(?string $url): ?string
    {
        if (! $url) {
            return null;
        }

        $host = parse_url(trim($url), PHP_URL_HOST);
        if (! $host) {
            return null;
        }

        $host = mb_strtolower(trim($host));
        // Strip leading www. if present
        $host = preg_replace('/^www\./i', '', $host);

        return $host ?: null;
    }

    /**
     * Synchronize tags for a given link.
     * If no tags are provided, automatically tags to the URL's domain/host.
     *
     * @param  array<array-key, mixed>|null  $tagNames
     */
    public static function syncTagsForLink(Link $link, User $user, ?array $tagNames = null): void
    {
        $cleanNames = [];

        if (is_array($tagNames)) {
            foreach ($tagNames as $name) {
                if (is_string($name)) {
                    $trimmed = mb_strtolower(trim($name));
                    $trimmed = trim(str_replace(',', '', $trimmed));
                    if ($trimmed !== '' && mb_strlen($trimmed) <= 50) {
                        $cleanNames[] = $trimmed;
                    }
                }
            }
            $cleanNames = array_values(array_unique($cleanNames));
        }

        // Auto-tag with domain host if no tags were selected
        if (empty($cleanNames)) {
            $domainTag = self::extractDomainTag($link->original_url);
            if ($domainTag) {
                $cleanNames[] = $domainTag;
            }
        }

        $tagIds = [];
        foreach ($cleanNames as $name) {
            $tag = Tag::firstOrCreate([
                'user_id' => $user->id,
                'name' => $name,
            ]);
            $tagIds[] = $tag->id;
        }

        $link->tags()->sync($tagIds);
    }

    protected function authorizeLink(Request $request, Link $link): void
    {
        if ($link->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized action on this link.');
        }
    }
}
