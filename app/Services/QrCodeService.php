<?php

namespace App\Services;

use BaconQrCode\Common\ErrorCorrectionLevel;
use BaconQrCode\Encoder\Encoder;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;

class QrCodeService
{
    /**
     * Generate an SVG QR code string.
     */
    public function generateSvg(string $text, int $size = 300): string
    {
        $renderer = new ImageRenderer(
            new RendererStyle($size, 1),
            new SvgImageBackEnd
        );

        $writer = new Writer($renderer);

        return $writer->writeString($text);
    }

    /**
     * Generate a PNG QR code binary string.
     */
    public function generatePng(string $text, int $size = 300): string
    {
        // Encode QR matrix
        $qrCode = Encoder::encode($text, ErrorCorrectionLevel::M(), 'UTF-8');
        $matrix = $qrCode->getMatrix();
        $matrixWidth = $matrix->getWidth();
        $matrixHeight = $matrix->getHeight();

        $margin = 2; // module blocks margin
        $totalModulesX = $matrixWidth + ($margin * 2);
        $totalModulesY = $matrixHeight + ($margin * 2);

        $moduleSize = max(1, (int) floor($size / $totalModulesX));
        $actualWidth = $totalModulesX * $moduleSize;
        $actualHeight = $totalModulesY * $moduleSize;

        if ($actualWidth < 1 || $actualHeight < 1) {
            throw new \RuntimeException('Invalid QR image dimensions.');
        }

        $image = imagecreatetruecolor($actualWidth, $actualHeight);
        if ($image === false) {
            throw new \RuntimeException('Could not allocate QR image.');
        }

        $white = imagecolorallocate($image, 255, 255, 255);
        $black = imagecolorallocate($image, 17, 24, 39); // sleek slate-900

        if ($white === false || $black === false) {
            throw new \RuntimeException('Could not allocate QR colors.');
        }

        imagefill($image, 0, 0, $white);

        for ($y = 0; $y < $matrixHeight; $y++) {
            for ($x = 0; $x < $matrixWidth; $x++) {
                if ($matrix->get($x, $y) === 1) {
                    $startX = ($x + $margin) * $moduleSize;
                    $startY = ($y + $margin) * $moduleSize;
                    imagefilledrectangle(
                        $image,
                        $startX,
                        $startY,
                        $startX + $moduleSize - 1,
                        $startY + $moduleSize - 1,
                        $black
                    );
                }
            }
        }

        ob_start();
        imagepng($image);
        $pngData = ob_get_clean();
        imagedestroy($image);

        return (string) $pngData;
    }

    /**
     * Generate an inline Data URI.
     */
    public function generateDataUri(string $text, int $size = 300, string $format = 'svg'): string
    {
        if (strtolower($format) === 'png') {
            $png = $this->generatePng($text, $size);

            return 'data:image/png;base64,'.base64_encode($png);
        }

        $svg = $this->generateSvg($text, $size);

        return 'data:image/svg+xml;utf8,'.rawurlencode($svg);
    }
}
