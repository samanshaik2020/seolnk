export function isHttpUrl(value: unknown): value is string {
    if (typeof value !== 'string' || value.length > 4096) return false
    try {
        const url = new URL(value)
        return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
    } catch {
        return false
    }
}
