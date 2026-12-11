'use client'

import { supabase } from '@/lib/supabase'

export async function authenticatedFetch(path: `/api/${string}`, options?: RequestInit) {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
        return Response.json({ error: 'Sign in to continue' }, { status: 401 })
    }

    const headers = new Headers(options?.headers)
    headers.set('Authorization', `Bearer ${session.access_token}`)
    return fetch(path, { ...options, headers })
}
