/**
 * Service Worker Registration for PWA support
 */
export function registerServiceWorker(): void {
    if (
        typeof window !== 'undefined' &&
        'serviceWorker' in navigator &&
        process.env.NODE_ENV !== 'test'
    ) {
        window.addEventListener('load', () => {
            navigator.serviceWorker
                .register('/sw.js')
                .then((registration) => {
                    registration.onupdatefound = () => {
                        const installingWorker = registration.installing;
                        if (installingWorker) {
                            installingWorker.onstatechange = () => {
                                if (
                                    installingWorker.state === 'installed' &&
                                    navigator.serviceWorker.controller
                                ) {
                                    console.log(
                                        '[PWA] New version available; will activate on next visit.',
                                    );
                                }
                            };
                        }
                    };
                })
                .catch((error) => {
                    console.warn(
                        '[PWA] Service worker registration error:',
                        error,
                    );
                });
        });
    }
}
