<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property bool $is_admin
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'is_admin'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'is_admin' => 'boolean',
        ];
    }

    /**
     * Get the links created by this user.
     *
     * @return HasMany<Link, $this>
     */
    public function links(): HasMany
    {
        return $this->hasMany(Link::class);
    }

    /**
     * Get the API keys associated with this user.
     *
     * @return HasMany<ApiKey, $this>
     */
    public function apiKeys(): HasMany
    {
        return $this->hasMany(ApiKey::class);
    }

    /**
     * Get the tags created by this user.
     *
     * @return HasMany<Tag, $this>
     */
    public function tags(): HasMany
    {
        return $this->hasMany(Tag::class);
    }

    /**
     * Get tracked websites owned by this user.
     *
     * @return HasMany<TrackedWebsite, $this>
     */
    public function trackedWebsites(): HasMany
    {
        return $this->hasMany(TrackedWebsite::class);
    }

    /**
     * Check if the user has administrative privileges.
     */
    public function isAdmin(): bool
    {
        return (bool) $this->is_admin;
    }

    /**
     * Get API key limit extension requests submitted by this user.
     *
     * @return HasMany<ApiKeyLimitRequest, $this>
     */
    public function limitRequests(): HasMany
    {
        return $this->hasMany(ApiKeyLimitRequest::class);
    }

    /**
     * Get the count of links created by this user today (both manual and API).
     */
    public function linksCreatedToday(): int
    {
        return $this->links()
            ->whereDate('created_at', Carbon::today())
            ->count();
    }

    /**
     * Get the count of links created by this user during the current month.
     */
    public function linksCreatedThisMonth(): int
    {
        return $this->links()
            ->whereYear('created_at', Carbon::now()->year)
            ->whereMonth('created_at', Carbon::now()->month)
            ->count();
    }

    /**
     * Get the effective daily link creation limit for this user.
     * Standard user cap is 50 links/day.
     * If user has approved limit extensions or custom API key limits, they inherit the higher limit.
     */
    public function getEffectiveDailyLimit(): ?int
    {
        if ($this->isAdmin()) {
            return null; // Unlimited for administrators
        }

        $approvedDaily = $this->limitRequests()
            ->where('status', 'approved')
            ->max('requested_daily_limit');

        $maxKeyDaily = $this->apiKeys()->max('daily_limit');

        return max(50, (int) $approvedDaily, (int) $maxKeyDaily);
    }

    /**
     * Get the effective monthly link creation limit for this user.
     * Standard user cap is 1,500 links/month.
     * If user has approved limit extensions or custom API key limits, they inherit the higher limit.
     */
    public function getEffectiveMonthlyLimit(): ?int
    {
        if ($this->isAdmin()) {
            return null; // Unlimited for administrators
        }

        $approvedMonthly = $this->limitRequests()
            ->where('status', 'approved')
            ->max('requested_monthly_limit');

        $maxKeyMonthly = $this->apiKeys()->max('monthly_limit');

        return max(1500, (int) $approvedMonthly, (int) $maxKeyMonthly);
    }

    /**
     * Check if user can create a link (manual or API).
     *
     * @return array{can_create: bool, error: string|null, daily_used: int, daily_limit: int|null, monthly_used: int, monthly_limit: int|null}
     */
    public function checkLinkCreationLimit(): array
    {
        if ($this->isAdmin()) {
            return [
                'can_create' => true,
                'error' => null,
                'daily_used' => $this->linksCreatedToday(),
                'daily_limit' => null,
                'monthly_used' => $this->linksCreatedThisMonth(),
                'monthly_limit' => null,
            ];
        }

        $dailyLimit = $this->getEffectiveDailyLimit();
        $monthlyLimit = $this->getEffectiveMonthlyLimit();

        $dailyUsed = $this->linksCreatedToday();
        $monthlyUsed = $this->linksCreatedThisMonth();

        if ($dailyLimit !== null && $dailyUsed >= $dailyLimit) {
            return [
                'can_create' => false,
                'error' => "Daily link creation limit reached ({$dailyUsed}/{$dailyLimit}). Standard accounts can create up to {$dailyLimit} links/day. To request a limit extension, submit an extension request under Developer Access.",
                'daily_used' => $dailyUsed,
                'daily_limit' => $dailyLimit,
                'monthly_used' => $monthlyUsed,
                'monthly_limit' => $monthlyLimit,
            ];
        }

        if ($monthlyLimit !== null && $monthlyUsed >= $monthlyLimit) {
            return [
                'can_create' => false,
                'error' => "Monthly link creation limit reached ({$monthlyUsed}/{$monthlyLimit}). Standard accounts can create up to {$monthlyLimit} links/month. To request a limit extension, submit an extension request under Developer Access.",
                'daily_used' => $dailyUsed,
                'daily_limit' => $dailyLimit,
                'monthly_used' => $monthlyUsed,
                'monthly_limit' => $monthlyLimit,
            ];
        }

        return [
            'can_create' => true,
            'error' => null,
            'daily_used' => $dailyUsed,
            'daily_limit' => $dailyLimit,
            'monthly_used' => $monthlyUsed,
            'monthly_limit' => $monthlyLimit,
        ];
    }
}
