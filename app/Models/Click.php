<?php

namespace App\Models;

use Database\Factories\ClickFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Click extends Model
{
    /** @use HasFactory<ClickFactory> */
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'link_id',
        'ip_hash',
        'referrer',
        'referrer_domain',
        'channel',
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'utm_term',
        'utm_content',
        'country_code',
        'country_name',
        'region',
        'city',
        'language',
        'language_name',
        'device_type',
        'device_brand',
        'browser',
        'browser_version',
        'os',
        'os_version',
        'screen_resolution',
        'clicked_at',
    ];

    protected $casts = [
        'clicked_at' => 'datetime',
    ];

    /** @return BelongsTo<Link, $this> */
    public function link(): BelongsTo
    {
        return $this->belongsTo(Link::class);
    }
}
