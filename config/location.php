<?php

use Stevebauman\Location\Drivers\IpApi;
use Stevebauman\Location\Drivers\MaxMind;

return [

    /*
    |--------------------------------------------------------------------------
    | Driver
    |--------------------------------------------------------------------------
    |
    | The default driver which will be used for geolocation resolution.
    |
    */

    'driver' => MaxMind::class,

    /*
    |--------------------------------------------------------------------------
    | Fallbacks
    |--------------------------------------------------------------------------
    |
    | Fallback drivers to try if the default driver fails.
    |
    */

    'fallbacks' => [
        IpApi::class,
    ],

    /*
    |--------------------------------------------------------------------------
    | MaxMind Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure the local MaxMind database path.
    |
    */

    'maxmind' => [
        'web' => [
            'enabled' => false,
            'user_id' => env('MAXMIND_USER_ID'),
            'license_key' => env('MAXMIND_LICENSE_KEY'),
            'options' => ['host' => 'geoip.maxmind.com'],
        ],
        'local' => [
            'type' => 'city',
            'path' => database_path('maxmind/GeoLite2-City.mmdb'),
            'url' => sprintf('https://download.maxmind.com/app/geoip_download?edition_id=GeoLite2-City&suffix=tar.gz&license_key=%s', env('MAXMIND_LICENSE_KEY')),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Testing Configuration
    |--------------------------------------------------------------------------
    */

    'testing' => [
        'enabled' => env('LOCATION_TESTING', true),
        'ip' => '66.102.0.0', // Google Mountain View
    ],

];
