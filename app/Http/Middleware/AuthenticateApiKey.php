<?php

namespace App\Http\Middleware;

use App\Models\ApiKey;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiKey
{
    /**
     * Handle an incoming request authenticated via API key.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken()
            ?: $request->header('X-API-Key')
            ?: $request->header('x-api-key')
            ?: $request->query('api_key');

        if (empty($token)) {
            return response()->json([
                'success' => false,
                'error' => 'API key required. Provide via Authorization: Bearer <key> or X-API-Key header.',
            ], 401);
        }

        $apiKey = ApiKey::where('key', $token)->with('user')->first();

        if (! $apiKey) {
            return response()->json([
                'success' => false,
                'error' => 'Invalid API key provided.',
            ], 401);
        }

        if (! $apiKey->is_active) {
            return response()->json([
                'success' => false,
                'error' => 'This API key has been deactivated.',
            ], 403);
        }

        if ($apiKey->isExpired()) {
            return response()->json([
                'success' => false,
                'error' => 'This API key has expired.',
            ], 403);
        }

        if (! $apiKey->user) {
            return response()->json([
                'success' => false,
                'error' => 'The user account associated with this API key no longer exists.',
            ], 401);
        }

        // Update last used timestamp
        $apiKey->updateQuietly(['last_used_at' => now()]);

        // Bind user and API key to request
        $request->setUserResolver(fn () => $apiKey->user);
        $request->attributes->set('api_key', $apiKey);

        return $next($request);
    }
}

