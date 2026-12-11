import { isHttpUrl } from '@/lib/http-url'

const shoppingApps = {
    'amazon.com': { name: 'Amazon', androidPackage: 'com.amazon.mShop.android.shopping' },
    'amazon.in': { name: 'Amazon', androidPackage: 'in.amazon.mShop.android.shopping' },
    'flipkart.com': { name: 'Flipkart', androidPackage: 'com.flipkart.android' },
} as const

export function getBioLinkDestination(value: unknown, userAgent: string) {
    if (!isHttpUrl(value)) return null

    const url = new URL(value)
    const webUrl = url.href
    const host = url.hostname.replace(/^www\./, '')
    const android = /Android/i.test(userAgent)
    const mobile = android || /iPhone|iPad|iPod|Mobile/i.test(userAgent)
    const app = url.protocol === 'https:' && !url.port && Object.hasOwn(shoppingApps, host)
        ? shoppingApps[host as keyof typeof shoppingApps]
        : null

    // Flipkart's affiliate endpoint performs its own app attribution and routing.
    const flipkartAffiliate = app?.name === 'Flipkart' && Array.from(url.searchParams.keys())
        .some(name => /^aff(?:id|extparam\d*)$/i.test(name))
    if (mobile && flipkartAffiliate) {
        url.hostname = 'dl.flipkart.com'
        if (url.pathname !== '/dl' && !url.pathname.startsWith('/dl/')) {
            url.pathname = '/dl' + url.pathname
        }
    }

    const useIntent = android && app && !flipkartAffiliate && !url.hash
    return {
        href: useIntent
            ? `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=${app.androidPackage};S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
            : url.href,
        webUrl,
        appName: mobile ? app?.name ?? null : null,
        canOfferWebFallback: Boolean(useIntent || url.href !== webUrl),
        target: mobile ? undefined : '_blank',
    }
}
