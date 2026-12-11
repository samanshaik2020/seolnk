import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { supabaseProjectUrl } from '@/lib/supabase-config'

export async function requireApiUser(request: Request) {
    const authorization = request.headers.get('authorization')
    const token = authorization?.match(/^Bearer (\S+)$/i)?.[1]
    const unauthorized = () => ({
        error: NextResponse.json({ error: 'Sign in to continue' }, { status: 401 })
    })

    if (!token) return unauthorized()

    const db = createClient(supabaseProjectUrl(), process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    })
    const { data: { user }, error } = await db.auth.getUser(token)
    if (error || !user) return unauthorized()

    return { user, db, error: null }
}

export async function validateCampaign(db: SupabaseClient, campaignId: unknown, userId: string) {
    if (campaignId == null || campaignId === '') return
    if (typeof campaignId !== 'string') {
        return NextResponse.json({ error: 'Invalid campaign ID' }, { status: 400 })
    }

    const { data, error } = await db.from('campaigns')
        .select('id').eq('id', campaignId).eq('user_id', userId).maybeSingle()
    if (!data || error) {
        return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }
}
