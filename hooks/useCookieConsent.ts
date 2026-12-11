'use client'

import { useSyncExternalStore } from 'react'

export type CookieConsentStatus = 'accepted' | 'rejected' | 'pending'

const consentEvent = 'seolnk-cookie-consent'

function subscribe(onChange: () => void) {
    window.addEventListener('storage', onChange)
    window.addEventListener(consentEvent, onChange)
    return () => {
        window.removeEventListener('storage', onChange)
        window.removeEventListener(consentEvent, onChange)
    }
}

function readConsent(): CookieConsentStatus {
    const consent = window.localStorage.getItem('cookie-consent')
    return consent === 'accepted' || consent === 'rejected' ? consent : 'pending'
}

function writeConsent(status: CookieConsentStatus) {
    if (status === 'pending') {
        window.localStorage.removeItem('cookie-consent')
        window.localStorage.removeItem('cookie-consent-date')
    } else {
        window.localStorage.setItem('cookie-consent', status)
        window.localStorage.setItem('cookie-consent-date', new Date().toISOString())
    }
    const analytics = window as Window & {
        gtag?: (command: 'consent', action: 'update', options: { analytics_storage: 'granted' | 'denied' }) => void
    }
    analytics.gtag?.('consent', 'update', { analytics_storage: status === 'accepted' ? 'granted' : 'denied' })
    window.dispatchEvent(new Event(consentEvent))
}

export function useCookieConsent() {
    const stored = useSyncExternalStore<CookieConsentStatus | null>(subscribe, readConsent, () => null)
    const consentStatus = stored ?? 'pending'

    return {
        consentStatus,
        isLoading: stored === null,
        hasConsent: consentStatus === 'accepted',
        hasRejected: consentStatus === 'rejected',
        isPending: consentStatus === 'pending',
        acceptCookies: () => writeConsent('accepted'),
        rejectCookies: () => writeConsent('rejected'),
        resetConsent: () => writeConsent('pending'),
    }
}
