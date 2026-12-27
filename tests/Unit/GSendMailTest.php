<?php

namespace Tests\Unit;

use App\Services\GSendMailService;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mailer\Exception\TransportException;
use Tests\TestCase;

class GSendMailTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Config::set('services.gsend.api_key', 'gsend_test_secret_key');
        Config::set('services.gsend.endpoint', 'https://gsend.glofora.com/api/v1/send-mail');
        Config::set('mail.default', 'gsend');
    }

    public function test_gsend_mail_service_sends_exact_custom_html_payload(): void
    {
        Http::fake([
            'https://gsend.glofora.com/api/v1/send-mail' => Http::response([
                'status' => 'success',
                'message' => 'Email queued successfully',
                'log_id' => 12345,
            ], 200),
        ]);

        $customHtml = '<h1>Direct Notification</h1><p>This is raw HTML content.</p>';

        $result = GSendMailService::send(
            to: 'recipient@example.com',
            subject: 'Direct Custom Mail Notice',
            customContent: $customHtml
        );

        $this->assertTrue($result['success']);
        $this->assertEquals(12345, $result['data']['log_id']);

        Http::assertSent(function ($request) use ($customHtml) {
            return $request->url() === 'https://gsend.glofora.com/api/v1/send-mail'
                && $request->hasHeader('Authorization', 'Bearer gsend_test_secret_key')
                && $request['to'] === 'recipient@example.com'
                && $request['from_name'] === config('app.name')
                && $request['subject'] === 'Direct Custom Mail Notice'
                && $request['custom_content'] === $customHtml
                && ! isset($request['from'])
                && is_array($request['attachments']);
        });
    }

    public function test_non_string_api_error_returns_a_readable_failure(): void
    {
        Http::fake(['*' => Http::response(['error' => ['invalid recipient']], 422)]);

        $result = GSendMailService::send('recipient@example.com', 'Subject', 'Body');

        $this->assertFalse($result['success']);
        $this->assertSame(422, $result['status']);
        $this->assertSame('API request failed with status 422', $result['error']);
    }

    public function test_gsend_transport_handles_api_failure(): void
    {
        Http::fake([
            'https://gsend.glofora.com/api/v1/send-mail' => Http::response([
                'error' => 'Daily quota reached for token',
            ], 429),
        ]);

        $this->expectException(TransportException::class);
        $this->expectExceptionMessage('Daily quota reached for token');

        Mail::raw('Plain text test content', function ($message) {
            $message->to('user@example.com')->subject('Testing failure');
        });
    }

    public function test_gsend_transport_sends_via_laravel_mail_facade_without_from_field(): void
    {
        Http::fake([
            'https://gsend.glofora.com/api/v1/send-mail' => Http::response([
                'status' => 'success',
                'message' => 'Delivered',
            ], 200),
        ]);

        Mail::raw('<h1>Test Notification</h1>', function ($message) {
            $message->to('user@example.com')
                ->subject('Test Notification');
        });

        Http::assertSent(function ($request) {
            return $request['to'] === 'user@example.com'
                && $request['from_name'] === config('app.name')
                && $request['subject'] === 'Test Notification'
                && ! empty($request['custom_content'])
                && ! isset($request['from'])
                && is_array($request['attachments']);
        });
    }
}
