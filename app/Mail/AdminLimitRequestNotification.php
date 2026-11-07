<?php

namespace App\Mail;

use App\Models\ApiKeyLimitRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AdminLimitRequestNotification extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * Create a new message instance.
     */
    public function __construct(
        public ApiKeyLimitRequest $limitRequest
    ) {}

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $userName = $this->limitRequest->user?->name ?? 'Client';
        $keyName = $this->limitRequest->apiKey?->name ?? 'API Key';

        return new Envelope(
            subject: "[Action Required] API Limit Extension Request: {$userName} ({$keyName})",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.admin-limit-request',
            with: [
                'limitRequest' => $this->limitRequest,
                'reviewUrl' => url('/admin/limit-requests'),
            ],
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}

