<?php

namespace App\Mail\Transport;

use Exception;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport\AbstractTransport;
use Symfony\Component\Mime\Message;
use Symfony\Component\Mime\MessageConverter;

class GSendTransport extends AbstractTransport
{
    /**
     * Create a new gSend transport instance.
     */
    public function __construct(
        protected ?string $apiKey,
        protected string $endpoint = 'https://gsend.glofora.com/api/v1/send-mail'
    ) {
        parent::__construct();
    }

    /**
     * {@inheritdoc}
     */
    protected function doSend(SentMessage $message): void
    {
        $original = $message->getOriginalMessage();
        if (! $original instanceof Message) {
            throw new TransportException('gSend requires a structured MIME message.');
        }

        $email = MessageConverter::toEmail($original);

        if (empty($this->apiKey)) {
            Log::warning('[gSend] GSEND_API_KEY is not set in environment. Mail dispatch simulated.', [
                'to' => array_map(fn ($addr) => $addr->getAddress(), $email->getTo()),
                'subject' => $email->getSubject(),
            ]);

            return;
        }

        $recipients = array_map(fn ($addr) => $addr->getAddress(), $email->getTo());
        $to = count($recipients) === 1 ? $recipients[0] : $recipients;

        $fromAddress = $email->getFrom()[0] ?? null;
        $fromName = ($fromAddress && ! empty($fromAddress->getName()))
            ? $fromAddress->getName()
            : config('app.name');

        $subject = $email->getSubject() ?: 'Notification';
        $html = $email->getHtmlBody();
        $text = $email->getTextBody();
        $bodyContent = $html ?: $text;

        // Parse attachments
        $attachments = [];
        foreach ($email->getAttachments() as $attachment) {
            $attachments[] = [
                'filename' => $attachment->getFilename(),
                'content_type' => $attachment->getContentType(),
                'content' => base64_encode($attachment->getBody()),
            ];
        }

        $payload = [
            'to' => $to,
            'subject' => $subject,
            'custom_content' => $bodyContent,
            'attachments' => $attachments,
        ];

        if (! empty($fromName)) {
            $payload['from_name'] = $fromName;
        }

        try {
            $response = Http::withToken($this->apiKey)
                ->acceptJson()
                ->asJson()
                ->timeout(15)
                ->post($this->endpoint, $payload);

            if ($response->failed()) {
                $errorMsg = $response->json('error') ?? $response->json('message') ?? $response->body();
                Log::error('[gSend] Dispatch failed: '.$errorMsg, [
                    'status' => $response->status(),
                    'endpoint' => $this->endpoint,
                ]);

                throw new TransportException('[gSend] Mail gateway returned error: '.$errorMsg);
            }

            Log::info('[gSend] Mail delivered successfully via gSend API.', [
                'to' => $to,
                'subject' => $subject,
                'response' => $response->json(),
            ]);
        } catch (Exception $e) {
            if ($e instanceof TransportException) {
                throw $e;
            }

            Log::error('[gSend] Network exception: '.$e->getMessage());
            throw new TransportException('[gSend] Could not connect to mail gateway: '.$e->getMessage(), 0, $e);
        }
    }

    /**
     * Get string representation of transport.
     */
    public function __toString(): string
    {
        return 'gsend';
    }
}
