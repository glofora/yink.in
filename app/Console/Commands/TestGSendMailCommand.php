<?php

namespace App\Console\Commands;

use App\Services\GSendMailService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

class TestGSendMailCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'gsend:test 
                            {email : Recipient email address} 
                            {--subject= : Optional custom email subject} 
                            {--content= : Optional raw custom HTML content}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Dispatch a test email using the gSend API gateway';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $recipient = $this->argument('email');
        $subject = $this->option('subject') ?: 'gSend Test Email - ' . config('app.name');
        $apiKey = config('services.gsend.api_key');
        $endpoint = config('services.gsend.endpoint');

        $this->info('Testing gSend Gateway Delivery...');
        $this->line("Endpoint: <comment>{$endpoint}</comment>");
        $this->line("API Key:  <comment>" . ($apiKey ? substr($apiKey, 0, 8) . '...' . substr($apiKey, -4) : '<NOT SET in .env>') . "</comment>");
        $this->line("To:       <comment>{$recipient}</comment>");

        if (empty($apiKey)) {
            $this->error('GSEND_API_KEY is not defined in your .env file.');
            $this->line('Add your API key from https://gsend.glofora.com/ to your .env file:');
            $this->line('GSEND_API_KEY=gsend_your_key_here');
            return Command::FAILURE;
        }

        $htmlContent = $this->option('content') ?: '
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #334155; }
                    .card { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
                    .logo-badge { background-color: #4f46e5; width: 36px; height: 36px; border-radius: 10px; display: inline-block; text-align: center; vertical-align: middle; line-height: 36px; color: #ffffff; font-size: 20px; font-weight: bold; }
                    .brand-name { font-size: 22px; font-weight: 800; color: #0f172a; margin-left: 8px; vertical-align: middle; letter-spacing: -0.5px; }
                    .accent { color: #4f46e5; }
                    h2 { color: #0f172a; font-size: 20px; font-weight: 700; margin-top: 24px; margin-bottom: 8px; }
                    p { font-size: 15px; line-height: 1.6; color: #475569; margin: 12px 0; }
                    .btn { display: inline-block; background-color: #4f46e5; color: #ffffff !important; padding: 12px 24px; border-radius: 8px; font-weight: 600; text-decoration: none; margin: 16px 0; font-size: 14px; }
                    .footer { margin-top: 24px; pt-4; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8; text-align: center; }
                </style>
            </head>
            <body>
                <div class="card">
                    <div style="text-align: center; margin-bottom: 20px;">
                        <span class="logo-badge">&#x26af;</span>
                        <span class="brand-name">yink<span class="accent">.in</span></span>
                    </div>
                    <h2>Delivery Verification</h2>
                    <p>Hello,</p>
                    <p>This is a verification notification dispatched via the <strong>gSend API gateway</strong> for <strong>' . config('app.name') . '</strong>.</p>
                    <p>Your API integration is authenticated and the email theme styling has been successfully applied.</p>
                    <div style="text-align: center;">
                        <a href="' . config('app.url') . '" class="btn">Open ' . config('app.name') . ' Dashboard &rarr;</a>
                    </div>
                    <div class="footer">
                        <p>&copy; ' . date('Y') . ' yink.in. All rights reserved.</p>
                        <p>Dispatched at: ' . now()->toRfc2822String() . '</p>
                    </div>
                </div>
            </body>
            </html>
        ';

        $this->line('Sending request via GSendMailService...');
        $result = GSendMailService::send($recipient, $subject, $htmlContent);

        if ($result['success']) {
            $this->info('✓ Email successfully queued/delivered via gSend!');
            if (! empty($result['data'])) {
                $this->line(json_encode($result['data'], JSON_PRETTY_PRINT));
            }
            return Command::SUCCESS;
        }

        $this->error('✗ gSend delivery failed: ' . ($result['error'] ?? 'Unknown error'));
        if (isset($result['status'])) {
            $this->line('HTTP Status: ' . $result['status']);
        }

        return Command::FAILURE;
    }
}

