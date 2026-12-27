<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $domain
 * @property string $tracking_token
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class TrackedWebsite extends Model
{
    /** @use HasFactory<Factory<static>> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'name',
        'domain',
        'tracking_token',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    /**
     * The user who owns this tracked website.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Pageviews collected for this website.
     *
     * @return HasMany<WebsitePageview, $this>
     */
    public function pageviews(): HasMany
    {
        return $this->hasMany(WebsitePageview::class, 'website_id');
    }

    /**
     * Generate a unique high-entropy tracking token.
     */
    public static function generateTrackingToken(): string
    {
        do {
            $token = 'wbs_'.Str::random(32);
        } while (static::where('tracking_token', $token)->exists());

        return $token;
    }

    /**
     * Normalize a domain string (strips protocol, www, port, and trailing path).
     */
    public static function normalizeDomain(string $input): string
    {
        $domain = trim($input);
        // Add scheme if missing so parse_url can extract host
        if (! preg_match('#^https?://#i', $domain)) {
            $domain = 'https://'.$domain;
        }

        $host = parse_url($domain, PHP_URL_HOST);
        if (! $host) {
            $host = preg_replace('#^https?://#i', '', $input);
            $host = explode('/', $host)[0];
        }

        // Strip www. prefix and port
        $host = preg_replace('/^www\./i', '', (string) $host);
        $host = explode(':', $host)[0];

        return strtolower(trim($host));
    }
}
