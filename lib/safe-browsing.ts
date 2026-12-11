import { isHttpUrl } from '@/lib/http-url'

interface SafeBrowsingMatch {
    threatType: string
    platformType: string
    threatEntryType: string
    threat: { url: string }
}

interface BatchSafetyResult {
    allSafe: boolean
    checked: boolean
    unsafeUrls: string[]
    threats: SafeBrowsingMatch[]
    warning?: string
}

export async function checkMultipleUrlsSafety(urls: unknown[]): Promise<BatchSafetyResult> {
    const invalidUrls = urls.filter(url => !isHttpUrl(url))
    if (invalidUrls.length) {
        const unsafeUrls = invalidUrls.map(url => typeof url === 'string' ? url : '')
        return {
            allSafe: false,
            checked: false,
            unsafeUrls,
            threats: unsafeUrls.map(url => ({
                threatType: 'INVALID_URL', platformType: '', threatEntryType: 'URL', threat: { url },
            })),
        }
    }

    const unavailable = (warning: string) => ({
        allSafe: true, checked: false, unsafeUrls: [], threats: [], warning,
    })
    const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY
    if (!apiKey) return unavailable('URL screening is unavailable')

    try {
        const endpoint = new URL('https://safebrowsing.googleapis.com/v4/threatMatches:find')
        endpoint.searchParams.set('key', apiKey)
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(5000),
            body: JSON.stringify({
                client: { clientId: 'seolnk', clientVersion: '1.0.0' },
                threatInfo: {
                    threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
                    platformTypes: ['ANY_PLATFORM'],
                    threatEntryTypes: ['URL'],
                    threatEntries: urls.map(url => ({ url })),
                },
            }),
        })
        if (!response.ok) {
            console.error('URL screening HTTP status:', response.status)
            return unavailable('URL screening is temporarily unavailable')
        }
        const { matches = [] }: { matches?: SafeBrowsingMatch[] } = await response.json()
        return {
            allSafe: matches.length === 0, checked: true,
            unsafeUrls: matches.map(match => match.threat.url), threats: matches,
        }
    } catch {
        return unavailable('URL screening is temporarily unavailable')
    }
}

export async function checkUrlSafety(url: unknown) {
    const { allSafe, checked, threats, warning } = await checkMultipleUrlsSafety([url])
    return { safe: allSafe, checked, threats, warning }
}

export function getThreatDescription(threatType: string): string {
    const descriptions: Record<string, string> = {
        INVALID_URL: 'Enter a valid HTTP or HTTPS URL',
        MALWARE: 'This URL may contain malware',
        SOCIAL_ENGINEERING: 'This URL may be a phishing site',
        UNWANTED_SOFTWARE: 'This URL may contain unwanted software',
        POTENTIALLY_HARMFUL_APPLICATION: 'This URL may contain a harmful application',
    }
    return descriptions[threatType] || 'This URL has been flagged as potentially dangerous'
}
