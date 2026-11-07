<?php

namespace Database\Factories;

use App\Http\Controllers\LinkController;
use App\Models\Link;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Link>
 */
class LinkFactory extends Factory
{
    protected $model = Link::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'original_url' => fake()->url(),
            'short_code' => LinkController::generateUniqueShortCode(),
            'custom_slug' => null,
            'title' => fake()->sentence(3),
            'is_active' => true,
            'expires_at' => null,
            'total_clicks' => 0,
        ];
    }
}

