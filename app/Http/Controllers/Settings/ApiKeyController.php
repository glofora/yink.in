<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Mail\AdminLimitRequestNotification;
use App\Models\ApiKey;
use App\Models\ApiKeyLimitRequest;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class ApiKeyController extends Controller
{
    /**
     * Display a listing of user API keys with limitation metrics.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();

        $apiKeys = $user->apiKeys()
            ->with(['limitRequests' => function ($q) {
                $q->latest()->limit(5);
            }])
            ->orderByDesc('created_at')
            ->get()
            ->map(function (ApiKey $key) {
                $status = $key->getLimitationStatus();
                $pendingRequest = $key->limitRequests->firstWhere('status', 'pending');

                return [
                    'id' => $key->id,
                    'name' => $key->name,
                    'key_preview' => $key->key_preview,
                    'daily_limit' => $key->daily_limit,
                    'monthly_limit' => $key->monthly_limit,
                    'yearly_limit' => $key->yearly_limit,
                    'is_active' => $key->is_active,
                    'is_expired' => $key->isExpired(),
                    'last_used_at' => $key->last_used_at?->diffForHumans() ?? 'Never',
                    'expires_at' => $key->expires_at?->format('Y-m-d') ?? null,
                    'created_at' => $key->created_at?->format('Y-m-d') ?? '',
                    'has_pending_request' => (bool) $pendingRequest,
                    'usage' => [
                        'daily_used' => $status['daily']['used'],
                        'daily_remaining' => $status['daily']['remaining'],
                        'daily_percentage' => $key->daily_limit ? min(100, round(($status['daily']['used'] / $key->daily_limit) * 100)) : 0,
                        'monthly_used' => $status['monthly']['used'],
                        'monthly_remaining' => $status['monthly']['remaining'],
                        'monthly_percentage' => $key->monthly_limit ? min(100, round(($status['monthly']['used'] / $key->monthly_limit) * 100)) : 0,
                        'yearly_used' => $status['yearly']['used'],
                        'yearly_remaining' => $status['yearly']['remaining'],
                        'yearly_percentage' => $key->yearly_limit ? min(100, round(($status['yearly']['used'] / $key->yearly_limit) * 100)) : 0,
                    ],
                ];
            });

        // Limit Extension Requests for the authenticated user's own keys
        $limitRequests = $user->limitRequests()
            ->with(['apiKey:id,name,key_preview', 'admin:id,name'])
            ->orderByDesc('created_at')
            ->take(15)
            ->get()
            ->map(function (ApiKeyLimitRequest $req) {
                return [
                    'id' => $req->id,
                    'api_key_id' => $req->api_key_id,
                    'api_key_name' => $req->apiKey?->name ?? 'Unknown Key',
                    'api_key_preview' => $req->apiKey?->key_preview ?? '',
                    'user_id' => $req->user_id,
                    'user_name' => $req->user?->name ?? 'Unknown User',
                    'user_email' => $req->user?->email ?? '',
                    'current_daily_limit' => $req->current_daily_limit,
                    'current_monthly_limit' => $req->current_monthly_limit,
                    'requested_daily_limit' => $req->requested_daily_limit,
                    'requested_monthly_limit' => $req->requested_monthly_limit,
                    'reason' => $req->reason,
                    'status' => $req->status,
                    'admin_notes' => $req->admin_notes,
                    'reviewed_by' => $req->admin?->name,
                    'reviewed_at' => $req->reviewed_at?->diffForHumans(),
                    'created_at' => $req->created_at?->format('M d, Y H:i'),
                ];
            });

        return Inertia::render('api-keys', [
            'api_keys' => $apiKeys,
            'new_key' => $request->session()->get('new_key'),
            'is_admin' => $isAdmin,
            'limit_requests' => $limitRequests,
            'max_defaults' => [
                'normal_max_daily' => 100,
                'normal_max_monthly' => 3000,
            ],
        ]);
    }

    /**
     * Create a new API key with custom limitation settings.
     * Normal users default to / cap at 100 daily and 3,000 monthly.
     * Admins can set any custom limits.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'daily_limit' => ['nullable', 'integer', 'min:1', $isAdmin ? 'max:10000000' : 'max:100'],
            'monthly_limit' => ['nullable', 'integer', 'min:1', $isAdmin ? 'max:100000000' : 'max:3000'],
            'yearly_limit' => ['nullable', 'integer', 'min:1', 'max:1000000000'],
            'expires_at' => ['nullable', 'date', 'after:now'],
        ], [
            'daily_limit.max' => 'Standard user account cap is 100 links/day. You can request a limit extension from an administrator.',
            'monthly_limit.max' => 'Standard user account cap is 3,000 links/month. You can request a limit extension from an administrator.',
        ]);

        $plainSecret = ApiKey::generateSecret();
        $preview = ApiKey::createPreview($plainSecret);

        // Standard user limits defaults: daily 100, monthly 3000
        $dailyLimit = ! empty($validated['daily_limit'])
            ? (int) $validated['daily_limit']
            : ($isAdmin ? null : 100);

        $monthlyLimit = ! empty($validated['monthly_limit'])
            ? (int) $validated['monthly_limit']
            : ($isAdmin ? null : 3000);

        $apiKey = $user->apiKeys()->create([
            'name' => trim($validated['name']),
            'key' => $plainSecret,
            'key_preview' => $preview,
            'daily_limit' => $dailyLimit,
            'monthly_limit' => $monthlyLimit,
            'yearly_limit' => ! empty($validated['yearly_limit']) ? (int) $validated['yearly_limit'] : null,
            'expires_at' => ! empty($validated['expires_at']) ? Carbon::parse($validated['expires_at']) : null,
            'is_active' => true,
        ]);

        return to_route('api-keys.index')
            ->with('success', 'API key generated successfully!')
            ->with('new_key', [
                'id' => $apiKey->id,
                'name' => $apiKey->name,
                'secret' => $plainSecret,
            ]);
    }

    /**
     * Submit a limit extension request for an API key by a normal user.
     */
    public function requestExtension(Request $request, ApiKey $apiKey): RedirectResponse
    {
        if ($apiKey->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized');
        }

        $existingPending = $apiKey->limitRequests()
            ->where('status', 'pending')
            ->exists();

        if ($existingPending) {
            return back()->with('error', 'You already have a pending limit extension request for this API key.');
        }

        $validated = $request->validate([
            'requested_daily_limit' => ['required', 'integer', 'min:1', 'max:10000000'],
            'requested_monthly_limit' => ['required', 'integer', 'min:1', 'max:100000000'],
            'reason' => ['required', 'string', 'min:10', 'max:1000'],
        ]);

        $limitRequest = ApiKeyLimitRequest::create([
            'api_key_id' => $apiKey->id,
            'user_id' => $request->user()->id,
            'current_daily_limit' => $apiKey->daily_limit,
            'current_monthly_limit' => $apiKey->monthly_limit,
            'requested_daily_limit' => (int) $validated['requested_daily_limit'],
            'requested_monthly_limit' => (int) $validated['requested_monthly_limit'],
            'reason' => trim($validated['reason']),
            'status' => 'pending',
        ]);

        // Eager load relations for email template
        $limitRequest->load(['user', 'apiKey']);

        // Dispatch notification email to all administrators
        try {
            $admins = User::where('is_admin', true)->get();
            foreach ($admins as $admin) {
                if (! empty($admin->email)) {
                    Mail::to($admin->email)->send(new AdminLimitRequestNotification($limitRequest));
                }
            }
        } catch (\Throwable $e) {
            Log::error('Failed to notify admins of limit request: ' . $e->getMessage(), [
                'limit_request_id' => $limitRequest->id,
                'error' => $e->getMessage(),
            ]);
        }

        return back()->with('success', 'Limit extension request submitted! Administrators have been notified via email.');
    }

    /**
     * Admin approves a limit extension request and applies the new quotas.
     */
    public function approveExtension(Request $request, ApiKeyLimitRequest $limitRequest): RedirectResponse
    {
        abort_unless($request->user()->isAdmin(), 403, 'Only administrators can review limit requests.');

        $validated = $request->validate([
            'approved_daily_limit' => ['required', 'integer', 'min:1', 'max:10000000'],
            'approved_monthly_limit' => ['required', 'integer', 'min:1', 'max:100000000'],
            'admin_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        // Update API key limits
        $limitRequest->apiKey?->update([
            'daily_limit' => (int) $validated['approved_daily_limit'],
            'monthly_limit' => (int) $validated['approved_monthly_limit'],
        ]);

        // Update request record
        $limitRequest->update([
            'status' => 'approved',
            'admin_id' => $request->user()->id,
            'admin_notes' => ! empty($validated['admin_notes']) ? trim($validated['admin_notes']) : 'Approved by administrator.',
            'reviewed_at' => now(),
        ]);

        return back()->with('success', 'Limit extension approved and new quotas applied to the API key.');
    }

    /**
     * Admin rejects a limit extension request with a note.
     */
    public function rejectExtension(Request $request, ApiKeyLimitRequest $limitRequest): RedirectResponse
    {
        abort_unless($request->user()->isAdmin(), 403, 'Only administrators can review limit requests.');

        $validated = $request->validate([
            'admin_notes' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $limitRequest->update([
            'status' => 'rejected',
            'admin_id' => $request->user()->id,
            'admin_notes' => trim($validated['admin_notes']),
            'reviewed_at' => now(),
        ]);

        return back()->with('success', 'Limit extension request has been rejected.');
    }

    /**
     * Admin directly updates limits for any API key.
     */
    public function updateLimits(Request $request, ApiKey $apiKey): RedirectResponse
    {
        abort_unless($request->user()->isAdmin(), 403, 'Only administrators can directly adjust key limits.');

        $validated = $request->validate([
            'daily_limit' => ['nullable', 'integer', 'min:1', 'max:10000000'],
            'monthly_limit' => ['nullable', 'integer', 'min:1', 'max:100000000'],
            'yearly_limit' => ['nullable', 'integer', 'min:1', 'max:1000000000'],
        ]);

        $apiKey->update([
            'daily_limit' => ! empty($validated['daily_limit']) ? (int) $validated['daily_limit'] : null,
            'monthly_limit' => ! empty($validated['monthly_limit']) ? (int) $validated['monthly_limit'] : null,
            'yearly_limit' => ! empty($validated['yearly_limit']) ? (int) $validated['yearly_limit'] : null,
        ]);

        return back()->with('success', "Limits updated for API key [{$apiKey->name}].");
    }

    /**
     * Toggle active status of an API key.
     */
    public function toggle(Request $request, ApiKey $apiKey): RedirectResponse
    {
        if ($apiKey->user_id !== $request->user()->id && ! $request->user()->isAdmin()) {
            abort(403, 'Unauthorized');
        }

        $apiKey->update([
            'is_active' => ! $apiKey->is_active,
        ]);

        $statusText = $apiKey->is_active ? 'activated' : 'paused';

        return back()->with('success', "API key has been {$statusText}.");
    }

    /**
     * Revoke / delete an API key.
     */
    public function destroy(Request $request, ApiKey $apiKey): RedirectResponse
    {
        if ($apiKey->user_id !== $request->user()->id && ! $request->user()->isAdmin()) {
            abort(403, 'Unauthorized');
        }

        $apiKey->delete();

        return back()->with('success', 'API key revoked successfully.');
    }
}
