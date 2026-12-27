<?php

namespace App\Http\Controllers\Api\v1;

use App\Http\Controllers\Controller;
use App\Http\Controllers\LinkController;
use App\Models\ApiKey;
use App\Models\Link;
use App\Services\OpenGraphService;
use App\Services\QrCodeService;
use App\Services\UrlValidator;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Throwable;

class LinkApiController extends Controller
{
    public function __construct(
        protected QrCodeService $qrCodeService
    ) {}

    /**
     * Generate a shortened link from an external application using API Key.
     */
    public function store(Request $request): JsonResponse
    {
        /** @var ApiKey $apiKey */
        $apiKey = $request->attributes->get('api_key');
        if (! $apiKey) {
            return response()->json([
                'success' => false,
                'error' => 'API key authentication required.',
            ], 401);
        }

        // 1. Enforce monthly and yearly quota limitations
        $limitStatus = $apiKey->getLimitationStatus();
        if (! $limitStatus['can_generate']) {
            return response()->json([
                'success' => false,
                'error' => $limitStatus['error_message'],
                'limits' => [
                    'daily' => $limitStatus['daily'],
                    'monthly' => $limitStatus['monthly'],
                    'yearly' => $limitStatus['yearly'],
                ],
            ], 429);
        }

        // 2. Normalize and validate incoming request parameters
        if ($request->filled('url') && ! $request->filled('original_url')) {
            $request->merge(['original_url' => $request->input('url')]);
        }

        $validated = $request->validate([
            'original_url' => ['required', 'string', 'url', 'max:2048'],
            'custom_slug' => ['nullable', 'string', 'max:60', 'regex:/^[a-zA-Z0-9_-]+$/', 'unique:links,custom_slug', 'unique:links,short_code'],
            'title' => ['nullable', 'string', 'max:1000'],
            'expires_at' => ['nullable', 'date', 'after:now'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
        ]);

        // 3. Security Guardrail: SSRF and reserved network checks
        if (! UrlValidator::isSafeUrl($validated['original_url'])) {
            return response()->json([
                'success' => false,
                'error' => 'The provided URL points to a private, loopback, or reserved network and cannot be shortened.',
                'errors' => [
                    'original_url' => ['The provided URL points to a private, loopback, or reserved network and cannot be shortened.'],
                ],
            ], 422);
        }

        // 4. Custom slug validation
        if (! empty($validated['custom_slug'])) {
            if (UrlValidator::isReservedSlug($validated['custom_slug'])) {
                return response()->json([
                    'success' => false,
                    'error' => 'The requested custom slug is a reserved system keyword. Please choose a different one.',
                ], 422);
            }
        }

        // 5. Generate unique short code and extract OG metadata
        $shortCode = LinkController::generateUniqueShortCode();
        $customSlug = ! empty($validated['custom_slug']) ? trim($validated['custom_slug']) : null;
        $meta = OpenGraphService::extractMetadata($validated['original_url']);
        $givenTitle = trim((string) ($validated['title'] ?? ''));
        $title = $givenTitle !== ''
            ? $givenTitle
            : (! empty($meta['title']) ? $meta['title'] : LinkController::guessTitle($validated['original_url']));
        $expiresAt = ! empty($validated['expires_at']) ? Carbon::parse($validated['expires_at']) : null;

        // 6. Create link record associated with user and API key
        $link = Link::create([
            'user_id' => $apiKey->user_id,
            'api_key_id' => $apiKey->id,
            'original_url' => $validated['original_url'],
            'short_code' => $shortCode,
            'custom_slug' => $customSlug,
            'title' => $title,
            'og_image_url' => $meta['image'],
            'expires_at' => $expiresAt,
            'is_active' => true,
            'total_clicks' => 0,
        ]);

        LinkController::syncTagsForLink($link, $apiKey->user()->firstOrFail(), $request->input('tags'));

        // 7. Warm Redis Cache for 24 hours
        $cachePayload = [
            'id' => $link->id,
            'original_url' => $link->original_url,
            'is_active' => true,
            'expires_at' => $link->expires_at ? $link->expires_at->toIso8601String() : null,
        ];

        try {
            Cache::store('redis')->put("link:resolve:{$link->short_code}", $cachePayload, now()->addHours(24));
            if ($link->custom_slug) {
                Cache::store('redis')->put("link:resolve:{$link->custom_slug}", $cachePayload, now()->addHours(24));
            }
        } catch (Throwable) {
            Cache::put("link:resolve:{$link->short_code}", $cachePayload, now()->addHours(24));
            if ($link->custom_slug) {
                Cache::put("link:resolve:{$link->custom_slug}", $cachePayload, now()->addHours(24));
            }
        }

        // 8. Re-evaluate real-time limitation status after creation
        $freshLimits = $apiKey->getLimitationStatus();

        return response()->json([
            'success' => true,
            'message' => 'Short link created successfully.',
            'data' => [
                'id' => $link->id,
                'original_url' => $link->original_url,
                'short_code' => $link->short_code,
                'custom_slug' => $link->custom_slug,
                'short_url' => $link->short_url,
                'title' => $link->title,
                'is_active' => $link->is_active,
                'expires_at' => $link->expires_at?->toIso8601String(),
                'total_clicks' => $link->total_clicks,
                'og_image_url' => $link->og_image_url,
                'tags' => $link->tags()->pluck('name')->values(),
                'qr_code_svg' => route('links.qr', ['link' => $link->id, 'format' => 'svg']),
                'qr_code_png' => route('links.qr', ['link' => $link->id, 'format' => 'png']),
                'created_at' => $link->created_at?->toIso8601String(),
            ],
            'limits' => [
                'daily' => $freshLimits['daily'],
                'monthly' => $freshLimits['monthly'],
                'yearly' => $freshLimits['yearly'],
            ],
        ], 201);
    }

    /**
     * List links generated by this API key or user account.
     */
    public function index(Request $request): JsonResponse
    {
        /** @var ApiKey $apiKey */
        $apiKey = $request->attributes->get('api_key');

        $links = Link::with('tags')
            ->where('user_id', $apiKey->user_id)
            ->orderByDesc('created_at')
            ->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $links->items(),
            'pagination' => [
                'current_page' => $links->currentPage(),
                'last_page' => $links->lastPage(),
                'per_page' => $links->perPage(),
                'total' => $links->total(),
            ],
            'limits' => $apiKey->getLimitationStatus(),
        ]);
    }

    /**
     * Get details and stats for a specific short link.
     */
    public function show(Request $request, string $code): JsonResponse
    {
        /** @var ApiKey $apiKey */
        $apiKey = $request->attributes->get('api_key');

        $link = Link::where('user_id', $apiKey->user_id)
            ->where(function ($q) use ($code) {
                $q->where('short_code', $code)
                    ->orWhere('custom_slug', $code);
            })
            ->first();

        if (! $link) {
            return response()->json([
                'success' => false,
                'error' => 'Link not found.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $link->id,
                'original_url' => $link->original_url,
                'short_code' => $link->short_code,
                'custom_slug' => $link->custom_slug,
                'short_url' => $link->short_url,
                'title' => $link->title,
                'is_active' => $link->is_active,
                'expires_at' => $link->expires_at?->toIso8601String(),
                'total_clicks' => $link->total_clicks,
                'og_image_url' => $link->og_image_url,
                'tags' => $link->tags()->pluck('name')->values(),
                'qr_code_svg' => route('links.qr', ['link' => $link->id, 'format' => 'svg']),
                'qr_code_png' => route('links.qr', ['link' => $link->id, 'format' => 'png']),
                'created_at' => $link->created_at?->toIso8601String(),
            ],
        ]);
    }

    /**
     * Delete a link via API.
     */
    public function destroy(Request $request, string $code): JsonResponse
    {
        /** @var ApiKey $apiKey */
        $apiKey = $request->attributes->get('api_key');

        $link = Link::where('user_id', $apiKey->user_id)
            ->where(function ($q) use ($code) {
                $q->where('short_code', $code)
                    ->orWhere('custom_slug', $code);
            })
            ->first();

        if (! $link) {
            return response()->json([
                'success' => false,
                'error' => 'Link not found.',
            ], 404);
        }

        // Clear cache
        try {
            Cache::store('redis')->forget("link:resolve:{$link->short_code}");
            if ($link->custom_slug) {
                Cache::store('redis')->forget("link:resolve:{$link->custom_slug}");
            }
        } catch (Throwable) {
            Cache::forget("link:resolve:{$link->short_code}");
            if ($link->custom_slug) {
                Cache::forget("link:resolve:{$link->custom_slug}");
            }
        }

        $link->delete();

        return response()->json([
            'success' => true,
            'message' => 'Link deleted successfully.',
        ]);
    }
}
