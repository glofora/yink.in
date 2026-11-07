<?php

namespace Database\Factories;

use App\Models\Click;
use App\Models\Link;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Click>
 */
class ClickFactory extends Factory
{
    protected $model = Click::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'link_id' => Link::factory(),
            'ip_hash' => hash('sha256', fake()->ipv4()),
            'referrer' => fake()->url(),
            'referrer_domain' => fake()->domainName(),
            'country_code' => fake()->countryCode(),
            'country_name' => fake()->country(),
            'city' => fake()->city(),
            'device_type' => fake()->randomElement(['desktop', 'mobile', 'tablet']),
            'browser' => fake()->randomElement(['Chrome', 'Safari', 'Firefox', 'Edge']),
            'os' => fake()->randomElement(['Windows', 'macOS', 'iOS', 'Android', 'Linux']),
            'clicked_at' => now(),
        ];
    }
}

