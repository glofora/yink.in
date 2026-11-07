<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ApiKeyLimitRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'api_key_id',
        'user_id',
        'current_daily_limit',
        'current_monthly_limit',
        'requested_daily_limit',
        'requested_monthly_limit',
        'reason',
        'status',
        'admin_id',
        'admin_notes',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'current_daily_limit' => 'integer',
            'current_monthly_limit' => 'integer',
            'requested_daily_limit' => 'integer',
            'requested_monthly_limit' => 'integer',
            'reviewed_at' => 'datetime',
        ];
    }

    public function apiKey(): BelongsTo
    {
        return $this->belongsTo(ApiKey::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id');
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }
}

