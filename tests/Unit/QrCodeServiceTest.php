<?php

namespace Tests\Unit;

use App\Services\QrCodeService;
use PHPUnit\Framework\TestCase;

class QrCodeServiceTest extends TestCase
{
    public function test_can_generate_svg_and_png(): void
    {
        $service = new QrCodeService();
        $svg = $service->generateSvg('https://yink.in/test', 200);
        $this->assertStringContainsString('<svg', $svg);

        $png = $service->generatePng('https://yink.in/test', 200);
        $this->assertNotEmpty($png);
        $this->assertStringStartsWith("\x89PNG", $png);
    }
}

