<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ApiKey;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminClientController extends Controller
{
    /**
     * Display a paginated, searchable, and filterable list of clients.
     */
    public function index(Request $request): Response
    {
        $search = trim($request->input('search', ''));
        $filter = $request->input('filter', 'all');

        $query = User::query()
            ->withCount(['apiKeys', 'links'])
            ->with(['apiKeys' => function ($q) {
                $q->orderByDesc('created_at');
            }]);

        // Search by Client Name or Email
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Filter clients by category
        if ($filter === 'has_keys') {
            $query->has('apiKeys');
        } elseif ($filter === 'has_links') {
            $query->has('links');
        } elseif ($filter === 'admins') {
            $query->where('is_admin', true);
        }

        $clients = $query->orderByDesc('created_at')
            ->paginate(15)
            ->withQueryString()
            ->through(function (User $user) {
                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'is_admin' => $user->isAdmin(),
                    'api_keys_count' => $user->api_keys_count,
                    'links_count' => $user->links_count,
                    'created_at' => $user->created_at?->format('M d, Y'),
                    'api_keys' => $user->apiKeys->map(function (ApiKey $key) {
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
                            'created_at' => $key->created_at?->format('M d, Y'),
                        ];
                    }),
                ];
            });

        return Inertia::render('admin/clients', [
            'clients' => $clients,
            'filters' => [
                'search' => $search,
                'filter' => $filter,
            ],
            'stats' => [
                'total_clients' => User::count(),
                'clients_with_api' => User::has('apiKeys')->count(),
                'total_api_keys' => ApiKey::count(),
                'active_api_keys' => ApiKey::where('is_active', true)->count(),
            ],
        ]);
    }

    /**
     * Update limits for a specific client's API key.
     */
    public function updateKeyLimits(Request $request, ApiKey $apiKey): RedirectResponse
    {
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

        return back()->with('success', "Limits updated for API key [{$apiKey->name}] of client [{$apiKey->user?->name}].");
    }

    /**
     * Toggle active status of a client's API key.
     */
    public function toggleKey(Request $request, ApiKey $apiKey): RedirectResponse
    {
        $apiKey->update([
            'is_active' => ! $apiKey->is_active,
        ]);

        $statusText = $apiKey->is_active ? 'activated' : 'paused';

        return back()->with('success', "API key [{$apiKey->name}] has been {$statusText}.");
    }
}

