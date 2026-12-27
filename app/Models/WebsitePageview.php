<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $website_id
 * @property string $session_id
 * @property string $page_url
 * @property string $pathname
 * @property string|null $referrer_host
 * @property string|null $country_code
 * @property string|null $city
 * @property string $device_type
 * @property string|null $browser
 * @property string|null $os
 * @property string|null $screen_resolution
 * @property Carbon $created_at
 */
class WebsitePageview extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'website_id',
        'session_id',
        'page_url',
        'pathname',
        'referrer_host',
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'country_code',
        'city',
        'language',
        'language_name',
        'device_type',
        'browser',
        'os',
        'screen_resolution',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    /**
     * The tracked website this pageview belongs to.
     */
    public function website(): BelongsTo
    {
        return $this->belongsTo(TrackedWebsite::class, 'website_id');
    }
}
