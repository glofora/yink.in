<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ApiKeyLimitRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminLimitRequestController extends Controller
{
    /**
     * Display a paginated, filterable list of API key limit extension requests.
     */
    public function index(Request $request): Response
    {
        $search = trim($request->input('search', ''));
        $status = $request->input('status', 'all');

        $query = ApiKeyLimitRequest::query()
            ->with(['user:id,name,email', 'apiKey:id,name,key_preview,daily_limit,monthly_limit', 'admin:id,name']);

        // Filter by Status (pending, approved, rejected, or all)
        if (in_array($status, ['pending', 'approved', 'rejected'], true)) {
            $query->where('status', $status);
        }

        // Search in user name, email, API key name, or reason
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('reason', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    })
                    ->orWhereHas('apiKey', function ($kq) use ($search) {
                        $kq->where('name', 'like', "%{$search}%")
                            ->orWhere('key_preview', 'like', "%{$search}%");
                    });
            });
        }

        $requests = $query->orderByDesc('created_at')
            ->paginate(15)
            ->withQueryString()
            ->through(function (ApiKeyLimitRequest $req) {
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

        return Inertia::render('admin/limit-requests', [
            'limit_requests' => $requests,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
            'counts' => [
                'all' => ApiKeyLimitRequest::count(),
                'pending' => ApiKeyLimitRequest::where('status', 'pending')->count(),
                'approved' => ApiKeyLimitRequest::where('status', 'approved')->count(),
                'rejected' => ApiKeyLimitRequest::where('status', 'rejected')->count(),
            ],
        ]);
    }

    /**
     * Admin approves a limit extension request and applies the new quotas.
     */
    public function approve(Request $request, ApiKeyLimitRequest $limitRequest): RedirectResponse
    {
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

        return back()->with('success', "Limit request approved! API key [{$limitRequest->apiKey?->name}] quotas updated.");
    }

    /**
     * Admin rejects a limit extension request with a note.
     */
    public function reject(Request $request, ApiKeyLimitRequest $limitRequest): RedirectResponse
    {
        $validated = $request->validate([
            'admin_notes' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $limitRequest->update([
            'status' => 'rejected',
            'admin_id' => $request->user()->id,
            'admin_notes' => trim($validated['admin_notes']),
            'reviewed_at' => now(),
        ]);

        return back()->with('success', 'Limit extension request rejected.');
    }

    /**
     * Admin edits a limit extension request (quotas, status, admin notes).
     */
    public function update(Request $request, ApiKeyLimitRequest $limitRequest): RedirectResponse
    {
        $validated = $request->validate([
            'requested_daily_limit' => ['required', 'integer', 'min:1', 'max:10000000'],
            'requested_monthly_limit' => ['required', 'integer', 'min:1', 'max:100000000'],
            'status' => ['required', 'in:pending,approved,rejected'],
            'admin_notes' => ['nullable', 'string', 'max:1000'],
            'apply_to_key' => ['nullable', 'boolean'],
        ]);

        $status = $validated['status'];
        $applyToKey = $request->boolean('apply_to_key');

        // If status is approved or admin explicitly opted to apply quotas to the key
        if ($status === 'approved' || $applyToKey) {
            $limitRequest->apiKey?->update([
                'daily_limit' => (int) $validated['requested_daily_limit'],
                'monthly_limit' => (int) $validated['requested_monthly_limit'],
            ]);
        }

        $limitRequest->update([
            'requested_daily_limit' => (int) $validated['requested_daily_limit'],
            'requested_monthly_limit' => (int) $validated['requested_monthly_limit'],
            'status' => $status,
            'admin_id' => $request->user()->id,
            'admin_notes' => ! empty($validated['admin_notes']) ? trim($validated['admin_notes']) : $limitRequest->admin_notes,
            'reviewed_at' => $status !== 'pending' ? ($limitRequest->reviewed_at ?? now()) : null,
        ]);

        return back()->with('success', "Limit request #{$limitRequest->id} updated successfully.");
    }
}

