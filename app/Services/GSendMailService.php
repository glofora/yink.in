<?php

namespace App\Services;

use Exception;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GSendMailService
{
    /**
     * Send email using custom HTML body content and custom subject line via gSend REST API.
     *
     * Reference payload structure:
     * {
     *   "to": "recipient@example.com",
     *   "subject": "Direct Custom Mail Notice",
     *   "custom_content": "<h1>Direct Notification</h1><p>This is raw HTML content.</p>",
     *   "attachments": []
     * }
     *
     * @param  string|list<string>  $to  Recipient email address or list of addresses
     * @param  string  $subject  Email subject line
     * @param  string  $customContent  Raw HTML or text body content
     * @param  list<array<string, mixed>>  $attachments  Array of attachments (defaults to empty)
     * @param  string|null  $fromName  Custom sender name (defaults to APP_NAME env/config)
     * @return array{success: true, data: mixed}|array{success: false, error: string, status?: int}
     */
    public static function send(
        string|array $to,
        string $subject,
        string $customContent,
        array $attachments = [],
        ?string $fromName = null
    ): array {
        $apiKey = config('services.gsend.api_key');
        $endpoint = config('services.gsend.endpoint', 'https://gsend.glofora.com/api/v1/send-mail');

        if (empty($apiKey)) {
            Log::warning('[gSend] GSEND_API_KEY is not configured in .env.');

            return [
                'success' => false,
                'error' => 'GSEND_API_KEY is not configured in .env',
            ];
        }

        $resolvedFromName = $fromName ?: config('app.name');

        $payload = [
            'to' => $to,
            'subject' => $subject,
            'custom_content' => $customContent,
            'attachments' => $attachments,
        ];

        if (! empty($resolvedFromName)) {
            $payload['from_name'] = $resolvedFromName;
        }

        try {
            $response = Http::withToken($apiKey)
                ->acceptJson()
                ->asJson()
                ->timeout(15)
                ->post($endpoint, $payload);

            if ($response->successful()) {
                Log::info('[gSend] Custom email dispatched successfully via gSend API', [
                    'to' => $to,
                    'subject' => $subject,
                ]);

                return [
                    'success' => true,
                    'data' => $response->json(),
                ];
            }

            $errorMessage = $response->json('error') ?? $response->json('message');
            if (! is_string($errorMessage)) {
                $errorMessage = 'API request failed with status '.$response->status();
            }
            Log::error('[gSend] API dispatch error: '.$errorMessage, [
                'status' => $response->status(),
                'response' => $response->body(),
            ]);

            return [
                'success' => false,
                'status' => $response->status(),
                'error' => $errorMessage,
            ];
        } catch (Exception $e) {
            Log::error('[gSend] Connection exception: '.$e->getMessage());

            return [
                'success' => false,
                'error' => $e->getMessage(),
            ];
        }
    }
}
