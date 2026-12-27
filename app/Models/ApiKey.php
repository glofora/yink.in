<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class ApiKey extends Model
{
    /** @use HasFactory<Factory<static>> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'name',
        'key',
        'key_preview',
        'daily_limit',
        'monthly_limit',
        'yearly_limit',
        'is_active',
        'last_used_at',
        'expires_at',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'daily_limit' => 'integer',
        'monthly_limit' => 'integer',
        'yearly_limit' => 'integer',
        'last_used_at' => 'datetime',
        'expires_at' => 'datetime',
    ];

    /**
     * User who owns this API key.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Links created via this API key.
     *
     * @return HasMany<Link, $this>
     */
    public function links(): HasMany
    {
        return $this->hasMany(Link::class);
    }

    /**
     * Limit extension requests for this API key.
     *
     * @return HasMany<ApiKeyLimitRequest, $this>
     */
    public function limitRequests(): HasMany
    {
        return $this->hasMany(ApiKeyLimitRequest::class);
    }

    /**
     * Generate a new cryptographically secure API key string.
     */
    public static function generateSecret(): string
    {
        return 'yink_live_'.Str::random(40);
    }

    /**
     * Generate the preview masked key (e.g. yink_live_...a1b2).
     */
    public static function createPreview(string $secret): string
    {
        $prefix = substr($secret, 0, 10);
        $suffix = substr($secret, -4);

        return $prefix.'...'.$suffix;
    }

    /**
     * Calculate links generated today (since midnight).
     */
    public function linksCreatedToday(): int
    {
        return $this->links()
            ->where('created_at', '>=', now()->startOfDay())
            ->count();
    }

    /**
     * Calculate links generated in the current calendar month.
     */
    public function linksCreatedThisMonth(): int
    {
        return $this->links()
            ->where('created_at', '>=', now()->startOfMonth())
            ->count();
    }

    /**
     * Calculate links generated in the current calendar year.
     */
    public function linksCreatedThisYear(): int
    {
        return $this->links()
            ->where('created_at', '>=', now()->startOfYear())
            ->count();
    }

    /**
     * Check if this API key is expired.
     */
    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->isPast();
    }

    /**
     * Get real-time limitation status and usage statistics across daily, monthly, and yearly windows.
     *
     * @return array{
     *     daily: array{limit: int|null, used: int, remaining: int|null, exceeded: bool},
     *     monthly: array{limit: int|null, used: int, remaining: int|null, exceeded: bool},
     *     yearly: array{limit: int|null, used: int, remaining: int|null, exceeded: bool},
     *     can_generate: bool,
     *     error_message: string|null
     * }
     */
    public function getLimitationStatus(): array
    {
        if (! $this->is_active) {
            return [
                'daily' => ['limit' => $this->daily_limit, 'used' => 0, 'remaining' => 0, 'exceeded' => false],
                'monthly' => ['limit' => $this->monthly_limit, 'used' => 0, 'remaining' => 0, 'exceeded' => false],
                'yearly' => ['limit' => $this->yearly_limit, 'used' => 0, 'remaining' => 0, 'exceeded' => false],
                'can_generate' => false,
                'error_message' => 'API key is deactivated. Please enable it in your dashboard settings.',
            ];
        }

        if ($this->isExpired()) {
            return [
                'daily' => ['limit' => $this->daily_limit, 'used' => 0, 'remaining' => 0, 'exceeded' => false],
                'monthly' => ['limit' => $this->monthly_limit, 'used' => 0, 'remaining' => 0, 'exceeded' => false],
                'yearly' => ['limit' => $this->yearly_limit, 'used' => 0, 'remaining' => 0, 'exceeded' => false],
                'can_generate' => false,
                'error_message' => 'API key has expired. Please update or generate a new key.',
            ];
        }

        $dailyUsed = $this->linksCreatedToday();
        $monthlyUsed = $this->linksCreatedThisMonth();
        $yearlyUsed = $this->linksCreatedThisYear();

        $dailyExceeded = $this->daily_limit !== null && $this->daily_limit > 0 && $dailyUsed >= $this->daily_limit;
        $monthlyExceeded = $this->monthly_limit !== null && $this->monthly_limit > 0 && $monthlyUsed >= $this->monthly_limit;
        $yearlyExceeded = $this->yearly_limit !== null && $this->yearly_limit > 0 && $yearlyUsed >= $this->yearly_limit;

        $dailyRemaining = $this->daily_limit !== null && $this->daily_limit > 0
            ? max(0, $this->daily_limit - $dailyUsed)
            : null;

        $monthlyRemaining = $this->monthly_limit !== null && $this->monthly_limit > 0
            ? max(0, $this->monthly_limit - $monthlyUsed)
            : null;

        $yearlyRemaining = $this->yearly_limit !== null && $this->yearly_limit > 0
            ? max(0, $this->yearly_limit - $yearlyUsed)
            : null;

        $errorMessage = null;
        if ($dailyExceeded) {
            $errorMessage = "Daily link generation limit reached for this API key. ({$dailyUsed}/{$this->daily_limit})";
        } elseif ($monthlyExceeded) {
            $errorMessage = "Monthly link generation limit reached for this API key. ({$monthlyUsed}/{$this->monthly_limit})";
        } elseif ($yearlyExceeded) {
            $errorMessage = "Yearly link generation limit reached for this API key. ({$yearlyUsed}/{$this->yearly_limit})";
        }

        return [
            'daily' => [
                'limit' => $this->daily_limit,
                'used' => $dailyUsed,
                'remaining' => $dailyRemaining,
                'exceeded' => $dailyExceeded,
            ],
            'monthly' => [
                'limit' => $this->monthly_limit,
                'used' => $monthlyUsed,
                'remaining' => $monthlyRemaining,
                'exceeded' => $monthlyExceeded,
            ],
            'yearly' => [
                'limit' => $this->yearly_limit,
                'used' => $yearlyUsed,
                'remaining' => $yearlyRemaining,
                'exceeded' => $yearlyExceeded,
            ],
            'can_generate' => ! $dailyExceeded && ! $monthlyExceeded && ! $yearlyExceeded,
            'error_message' => $errorMessage,
        ];
    }
}
