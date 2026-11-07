<?php

namespace App\Http\Controllers;

use App\Jobs\ProcessClickJob;
use App\Models\Link;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Throwable;

class RedirectController extends Controller
{
    /**
     * Resolve and redirect short link.
     */
    public function handle(Request $request, string $code): RedirectResponse|Response
    {
        $cacheKey = "link:resolve:{$code}";
        $linkData = null;

        // 1. Fetch link metadata from Redis key link:resolve:{code}
        try {
            $linkData = Cache::store('redis')->get($cacheKey);
        } catch (Throwable) {
            $linkData = Cache::get($cacheKey);
        }

        // 2. If absent from cache, query database
        if (! $linkData) {
            $link = Link::where('short_code', $code)
                ->orWhere('custom_slug', $code)
                ->first(['id', 'original_url', 'is_active', 'expires_at']);

            if (! $link) {
                abort(404, 'Link not found');
            }

            $linkData = [
                'id' => $link->id,
                'original_url' => $link->original_url,
                'is_active' => (bool) $link->is_active,
                'expires_at' => $link->expires_at ? $link->expires_at->toIso8601String() : null,
            ];

            // Store record in Redis for 24 hours
            try {
                Cache::store('redis')->put($cacheKey, $linkData, now()->addHours(24));
            } catch (Throwable) {
                Cache::put($cacheKey, $linkData, now()->addHours(24));
            }
        }

        // 3. Validate is_active === true and (expires_at === null || expires_at > now())
        $isActive = (bool) ($linkData['is_active'] ?? false);
        $expiresAt = ! empty($linkData['expires_at']) ? Carbon::parse($linkData['expires_at']) : null;

        if (! $isActive || ($expiresAt !== null && $expiresAt->isPast())) {
            abort(404, 'Link is inactive or expired');
        }

        // 4. Push payload to queue on 'clicks' (or execute immediately if sync)
        try {
            $clickPayload = [
                'link_id' => (int) $linkData['id'],
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'referrer' => $request->headers->get('referer'),
                'accept_language' => $request->headers->get('accept-language'),
                'query_params' => $request->query(),
                'screen_resolution' => $request->query('sr'),
                'clicked_at' => now()->toDateTimeString(),
            ];

            if (config('queue.default') === 'sync') {
                ProcessClickJob::dispatchSync($clickPayload);
            } else {
                ProcessClickJob::dispatch($clickPayload)->onQueue('clicks');
            }
        } catch (Throwable) {
            // Ensure redirect never breaks if queue dispatch encounters transient error
        }

        // 5. Return redirect away 302
        return redirect()->away($linkData['original_url'], 302);
    }
}

