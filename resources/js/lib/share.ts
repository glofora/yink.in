export interface ShareLinkInput {
    title?: string | null;
    short_url?: string;
    custom_slug?: string | null;
    short_code: string;
    display_code?: string;
}

/**
 * Share a short link cleanly via the Web Share API with full link title as
 * description and a single URL, falling back when Web Share is unavailable.
 */
export async function shareShortLink(
    link: ShareLinkInput,
    fallback: () => void | Promise<void>,
): Promise<void> {
    const shortUrl =
        link.short_url ||
        `${window.location.origin}/${link.custom_slug || link.short_code}`;
    const description =
        link.title?.trim() ||
        link.display_code ||
        link.custom_slug ||
        link.short_code;

    const shareData = {
        title: description,
        text: description,
        url: shortUrl,
    };

    if (
        typeof navigator !== 'undefined' &&
        navigator.share &&
        (!navigator.canShare || navigator.canShare(shareData))
    ) {
        try {
            await navigator.share(shareData);
            return;
        } catch (err: unknown) {
            if (err instanceof Error && err.name === 'AbortError') {
                return;
            }
        }
    }

    await fallback();
}

