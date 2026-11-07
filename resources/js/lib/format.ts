export function truncateUrl(url: string, maxLength: number = 45): string {
    if (!url) return '';
    try {
        const parsed = new URL(url);
        const display =
            parsed.hostname +
            (parsed.pathname !== '/' ? parsed.pathname : '') +
            parsed.search;
        return display.length > maxLength
            ? display.slice(0, maxLength) + '…'
            : display;
    } catch {
        return url.length > maxLength ? url.slice(0, maxLength) + '…' : url;
    }
}

export function formatNumber(num: number): string {
    return new Intl.NumberFormat('en-US').format(num);
}

export function formatDate(dateString: string): string {
    if (!dateString) return '—';
    try {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        }).format(date);
    } catch {
        return dateString;
    }
}

export function getCountryFlag(code: string): string {
    if (!code || code === 'XX' || code.length !== 2) return '🌐';
    const codePoints = code
        .toUpperCase()
        .split('')
        .map((char) => 127397 + char.charCodeAt(0));
    try {
        return String.fromCodePoint(...codePoints);
    } catch {
        return '🌐';
    }
}
