export function authRedirect(next: string | null) {
    if (!next?.startsWith('/') || next.startsWith('//')) return '/dashboard'
    const origin = 'https://seolnk.invalid'
    try {
        const url = new URL(next, origin)
        if (url.origin === origin && !url.pathname.startsWith('//')) {
            return url.pathname + url.search + url.hash
        }
    } catch {
        // Fall back to the signed-in landing page for invalid paths.
    }
    return '/dashboard'
}
