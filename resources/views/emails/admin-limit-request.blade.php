<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>New API Limit Extension Request</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            background-color: #f8fafc;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #334155;
            -webkit-font-smoothing: antialiased;
        }
        .wrapper {
            width: 100%;
            table-layout: fixed;
            background-color: #f8fafc;
            padding: 32px 16px;
        }
        .main-card {
            max-width: 600px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 12px;
            border: 1px solid #e2e8f0;
            overflow: hidden;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05);
        }
        .header {
            background-color: #4f46e5;
            background: linear-gradient(135deg, #4f46e5 0%, #4338ca 100%);
            padding: 24px 32px;
            text-align: left;
        }
        .brand {
            color: #ffffff;
            font-size: 22px;
            font-weight: 800;
            letter-spacing: -0.5px;
            text-decoration: none;
        }
        .brand-dot {
            color: #a5b4fc;
        }
        .badge {
            display: inline-block;
            background-color: rgba(255, 255, 255, 0.2);
            color: #ffffff;
            font-size: 11px;
            font-weight: 600;
            padding: 4px 10px;
            border-radius: 9999px;
            margin-left: 10px;
            vertical-align: middle;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .content {
            padding: 32px;
        }
        h1 {
            color: #0f172a;
            font-size: 20px;
            font-weight: 700;
            margin-top: 0;
            margin-bottom: 12px;
        }
        p {
            font-size: 14px;
            line-height: 1.6;
            color: #475569;
            margin: 0 0 16px;
        }
        .info-table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            overflow: hidden;
        }
        .info-table td {
            padding: 10px 14px;
            font-size: 13px;
            border-bottom: 1px solid #e2e8f0;
        }
        .info-table tr:last-child td {
            border-bottom: none;
        }
        .info-label {
            width: 35%;
            color: #64748b;
            font-weight: 500;
        }
        .info-value {
            color: #0f172a;
            font-weight: 600;
        }
        .highlight-quota {
            color: #4f46e5;
            font-weight: 700;
        }
        .justification-box {
            background-color: #f1f5f9;
            border-left: 4px solid #4f46e5;
            padding: 14px 16px;
            border-radius: 0 8px 8px 0;
            margin: 20px 0;
            font-size: 13px;
            line-height: 1.6;
            color: #334155;
        }
        .justification-title {
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #4f46e5;
            margin-bottom: 4px;
        }
        .btn-container {
            text-align: center;
            margin: 28px 0 16px;
        }
        .btn {
            display: inline-block;
            background-color: #4f46e5;
            color: #ffffff !important;
            padding: 12px 28px;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 600;
            text-decoration: none;
            box-shadow: 0 2px 4px rgba(79, 70, 229, 0.25);
        }
        .btn:hover {
            background-color: #4338ca;
        }
        .footer {
            padding: 24px 32px;
            background-color: #f8fafc;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            font-size: 12px;
            color: #94a3b8;
            line-height: 1.5;
        }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="main-card">
            <!-- Header with Indigo Theme -->
            <div class="header">
                <span class="brand">yink<span class="brand-dot">.in</span></span>
                <span class="badge">Admin Notification</span>
            </div>

            <!-- Body -->
            <div class="content">
                <h1>New API Quota Extension Request</h1>
                <p>Hello Admin,</p>
                <p>
                    A client has submitted a request to increase their API link shortening limits. Details of the request are outlined below:
                </p>

                <!-- Information Table -->
                <table class="info-table">
                    <tr>
                        <td class="info-label">Client Name</td>
                        <td class="info-value">{{ $limitRequest->user?->name ?? 'Unknown User' }}</td>
                    </tr>
                    <tr>
                        <td class="info-label">Client Email</td>
                        <td class="info-value">
                            <a href="mailto:{{ $limitRequest->user?->email }}" style="color: #4f46e5; text-decoration: none;">
                                {{ $limitRequest->user?->email ?? 'N/A' }}
                            </a>
                        </td>
                    </tr>
                    <tr>
                        <td class="info-label">API Key</td>
                        <td class="info-value">
                            {{ $limitRequest->apiKey?->name ?? 'API Key #' . $limitRequest->api_key_id }}
                            @if($limitRequest->apiKey?->key_preview)
                                <span style="color: #64748b; font-weight: normal; font-size: 12px;">({{ $limitRequest->apiKey->key_preview }})</span>
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td class="info-label">Current Limits</td>
                        <td class="info-value">
                            {{ number_format($limitRequest->current_daily_limit ?? 100) }} /day &bull;
                            {{ $limitRequest->current_monthly_limit ? number_format($limitRequest->current_monthly_limit) . ' /mo' : '3,000 /mo' }}
                        </td>
                    </tr>
                    <tr>
                        <td class="info-label">Requested Daily</td>
                        <td class="info-value highlight-quota">
                            {{ number_format($limitRequest->requested_daily_limit) }} links/day
                        </td>
                    </tr>
                    <tr>
                        <td class="info-label">Requested Monthly</td>
                        <td class="info-value highlight-quota">
                            {{ number_format($limitRequest->requested_monthly_limit) }} links/month
                        </td>
                    </tr>
                    <tr>
                        <td class="info-label">Submitted At</td>
                        <td class="info-value">{{ $limitRequest->created_at?->format('M d, Y H:i T') ?? now()->toDateTimeString() }}</td>
                    </tr>
                </table>

                <!-- Justification -->
                <div class="justification-box">
                    <div class="justification-title">Client's Business Reason</div>
                    <div>&ldquo;{{ $limitRequest->reason }}&rdquo;</div>
                </div>

                <!-- Call to action button -->
                <div class="btn-container">
                    <a href="{{ $reviewUrl }}" class="btn" target="_blank">
                        Review & Approve in Admin Panel &rarr;
                    </a>
                </div>

                <p style="font-size: 12px; color: #94a3b8; text-align: center; margin-top: 20px;">
                    You can also edit or customize the approved limits directly on the administration page.
                </p>
            </div>

            <!-- Footer -->
            <div class="footer">
                <p style="margin: 0 0 6px;">
                    &copy; {{ date('Y') }} <strong>yink.in</strong>. All rights reserved.
                </p>
                <p style="margin: 0;">
                    You received this email because you are designated as an administrator for yink.in.
                </p>
            </div>
        </div>
    </div>
</body>
</html>

