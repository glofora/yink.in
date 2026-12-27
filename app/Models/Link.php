<?php

namespace App\Models;

use Database\Factories\LinkFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** @property string $short_code */
class Link extends Model
{
    /** @use HasFactory<LinkFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'api_key_id',
        'original_url',
        'short_code',
        'custom_slug',
        'title',
        'og_image_url',
        'has_qr',
        'is_active',
        'expires_at',
        'total_clicks',
    ];

    protected $casts = [
        'has_qr' => 'boolean',
        'is_active' => 'boolean',
        'expires_at' => 'datetime',
        'total_clicks' => 'integer',
    ];

    protected $appends = [
        'short_url',
        'display_code',
    ];

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<ApiKey, $this> */
    public function apiKey(): BelongsTo
    {
        return $this->belongsTo(ApiKey::class);
    }

    /** @return HasMany<Click, $this> */
    public function clicks(): HasMany
    {
        return $this->hasMany(Click::class);
    }

    /** @return BelongsToMany<Tag, $this> */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class)->withTimestamps();
    }

    public function getDisplayCodeAttribute(): string
    {
        return $this->custom_slug ?: $this->short_code;
    }

    public function getShortUrlAttribute(): string
    {
        $code = $this->display_code;

        return url('/'.$code);
    }

    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->isPast();
    }

    public function isUsable(): bool
    {
        return $this->is_active && ! $this->isExpired();
    }
}
