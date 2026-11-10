export interface TagItem {
    id: number;
    name: string;
    links_count?: number;
}

export interface LinkItem {
    id: number;
    user_id: number;
    original_url: string;
    short_code: string;
    custom_slug: string | null;
    display_code: string;
    short_url: string;
    title: string | null;
    og_image_url?: string | null;
    has_qr?: boolean;
    is_active: boolean;
    expires_at: string | null;
    total_clicks: number;
    tags?: TagItem[];
    created_at: string;
    updated_at: string;
}

export interface PaginatedLinks {
    data: LinkItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
}

export interface DashboardStats {
    total_links: number;
    total_clicks: number;
    active_links: number;
    unique_visitors?: number;
}

export interface DashboardFilters {
    search?: string;
    status?: 'all' | 'active' | 'paused' | 'expired';
    tag?: string;
    sort?:
        | 'newest'
        | 'oldest'
        | 'most_clicks'
        | 'least_clicks'
        | 'title_asc'
        | 'title_desc';
    per_page?: number;
    date_preset?: string;
    date_from?: string;
    date_to?: string;
}

export interface DashboardCounts {
    all: number;
    active: number;
    paused: number;
    expired: number;
}

export interface UserLimits {
    can_create: boolean;
    error: string | null;
    daily_used: number;
    daily_limit: number | null;
    monthly_used: number;
    monthly_limit: number | null;
}

export interface MetricCardData {
    total_clicks: number;
    unique_visitors: number;
    top_referrer: { domain: string; count: number } | null;
    top_country: { code: string; name: string; count: number } | null;
    top_channel?: { name: string; count: number } | null;
    top_language?: { name: string; code?: string; count: number } | null;
}

export interface TrendDataPoint {
    label: string;
    date?: string;
    timestamp?: number;
    clicks: number;
}

export interface ChannelItem {
    name: string;
    count: number;
    percentage: number;
}

export interface ReferrerItem {
    domain: string;
    count: number;
    percentage: number;
}

export interface CountryItem {
    code: string;
    name: string;
    count: number;
    percentage: number;
}

export interface CityItem {
    city: string;
    country_code: string;
    count: number;
    percentage: number;
}

export interface LanguageItem {
    name: string;
    code: string;
    count: number;
    percentage: number;
}

export interface UtmItem {
    name: string;
    count: number;
    percentage: number;
}

export interface DeviceItem {
    name: string;
    count: number;
    percentage: number;
}

export interface BrowserItem {
    name: string;
    browser?: string;
    version?: string | null;
    count: number;
    percentage: number;
}

export interface OsItem {
    name: string;
    os?: string;
    version?: string | null;
    count: number;
    percentage: number;
}

export interface RecentClickItem {
    id: number;
    country_code: string;
    country_name: string;
    city: string;
    channel: string;
    device_type: string;
    device_brand: string | null;
    browser: string;
    os: string;
    language: string | null;
    screen_resolution: string | null;
    referrer: string;
    ip_preview: string;
    clicked_at: string;
    clicked_at_exact: string;
}

export interface ApiKeyItem {
    id: number;
    name: string;
    key_preview: string;
    daily_limit: number | null;
    monthly_limit: number | null;
    yearly_limit: number | null;
    is_active: boolean;
    is_expired: boolean;
    last_used_at: string;
    expires_at: string | null;
    created_at: string;
    has_pending_request?: boolean;
    usage: {
        daily_used: number;
        daily_remaining: number | null;
        daily_percentage: number;
        monthly_used: number;
        monthly_remaining: number | null;
        monthly_percentage: number;
        yearly_used: number;
        yearly_remaining: number | null;
        yearly_percentage: number;
    };
}

export interface ApiKeyLimitRequestItem {
    id: number;
    api_key_id: number;
    api_key_name: string;
    api_key_preview: string;
    user_id: number;
    user_name: string;
    user_email: string;
    current_daily_limit: number | null;
    current_monthly_limit: number | null;
    requested_daily_limit: number;
    requested_monthly_limit: number;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    admin_notes: string | null;
    reviewed_by?: string | null;
    reviewed_at?: string | null;
    created_at: string;
}
