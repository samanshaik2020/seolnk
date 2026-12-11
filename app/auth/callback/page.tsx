'use client'

import { Suspense, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { authRedirect } from '@/lib/auth-redirect'
import { supabase } from '@/lib/supabase'

function Callback() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const next = authRedirect(searchParams.get('next'))

    useEffect(() => {
        let current = true
        // The browser client finishes processing the OAuth callback before returning the session.
        supabase.auth.getSession().then(({ data, error }) => {
            if (!current) return
            router.replace(!error && data.session ? next : '/login?error=auth_failed')
        }, () => {
            if (current) router.replace('/login?error=auth_failed')
        })
        return () => { current = false }
    }, [next, router])

    return <p role="status" className="p-8 text-center">Completing sign-in…</p>
}

export default function AuthCallbackPage() {
    return (
        <Suspense fallback={<p role="status" className="p-8 text-center">Completing sign-in…</p>}>
            <Callback />
        </Suspense>
    )
}
