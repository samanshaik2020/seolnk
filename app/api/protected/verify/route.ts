import { supabaseAdmin as supabase } from '@/lib/supabase-admin'
import { NextRequest, NextResponse } from 'next/server'
import { hashLinkPassword, verifyLinkPassword } from '@/lib/link-password'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { slug, password } = body

        if (typeof slug !== 'string' || typeof password !== 'string' || !password || password.length > 256) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        // Fetch the link
        const { data: link, error } = await supabase
            .from('password_protected_links')
            .select('id, is_active, password_hash, original_url')
            .eq('slug', slug)
            .single()

        if (error || !link) {
            return NextResponse.json({ error: 'Link not found' }, { status: 404 })
        }

        if (!link.is_active) {
            return NextResponse.json({ error: 'Link is inactive' }, { status: 403 })
        }

        // Verify password
        if (!await verifyLinkPassword(password, link.password_hash)) {
            return NextResponse.json({ error: 'Incorrect password' }, { status: 401 })
        }

        if (!link.password_hash.startsWith('scrypt:')) {
            await supabase.from('password_protected_links')
                .update({ password_hash: await hashLinkPassword(password) })
                .eq('id', link.id).eq('password_hash', link.password_hash)
        }

        // Log analytics with referrer and user agent
        try {
            const referrer = request.headers.get('referer') || null
            const userAgent = request.headers.get('user-agent') || null

            await supabase.from('password_link_analytics').insert({
                link_id: link.id,
                referrer,
                user_agent: userAgent,
            })
        } catch (e) {
            console.error('Analytics error:', e)
        }

        // Return the destination URL
        return NextResponse.json({ url: link.original_url })
    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
