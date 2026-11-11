import React, { useMemo, useState } from 'react';
import { Globe } from 'lucide-react';

interface LinkThumbnailProps {
    url: string;
    ogImage?: string | null;
    title?: string | null;
}

/**
 * Displays the destination's Open Graph preview image, falling back to its
 * high-resolution favicon or a neutral globe icon.
 */
export function LinkThumbnail({ url, ogImage, title }: LinkThumbnailProps) {
    const [imgError, setImgError] = useState(false);
    const [faviconError, setFaviconError] = useState(false);

    const domain = useMemo(() => {
        try {
            const trimmed = url.trim();
            const withProto =
                trimmed.startsWith('http://') || trimmed.startsWith('https://')
                    ? trimmed
                    : `https://${trimmed}`;
            const parsed = new URL(withProto);
            return parsed.hostname.replace(/^www\./, '');
        } catch {
            return '';
        }
    }, [url]);

    const faviconUrl = domain
        ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
        : null;

    if (ogImage && !imgError) {
        return (
            <img
                src={ogImage}
                alt={title || domain || 'Preview'}
                loading="lazy"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover/thumb:scale-110"
            />
        );
    }

    if (faviconUrl && !faviconError) {
        return (
            <div className="flex h-full w-full items-center justify-center bg-muted/40 p-2">
                <img
                    src={faviconUrl}
                    alt={domain}
                    loading="lazy"
                    onError={() => setFaviconError(true)}
                    className="h-7 w-7 rounded-sm object-contain transition-transform duration-200 group-hover/thumb:scale-110 sm:h-8 sm:w-8"
                />
            </div>
        );
    }

    return (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500/10 to-purple-500/10 text-indigo-500">
            <Globe className="h-7 w-7 transition-transform duration-200 group-hover/thumb:scale-110 sm:h-8 sm:w-8" />
        </div>
    );
}
