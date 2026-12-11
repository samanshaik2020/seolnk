import { supabaseAdmin as supabase } from '@/lib/supabase-admin'
import { NextRequest, NextResponse } from 'next/server'
import { hashLinkPassword, verifyLinkPassword } from '@/lib/link-password'

// POST - Verify password for a protected bio link
export async function POST(request: NextRequest) {
    try {
        const { link_id, password } = await request.json()

        if (typeof link_id !== 'string' || typeof password !== 'string' || !password || password.length > 256) {
            return NextResponse.json({ error: 'Link ID and password are required' }, { status: 400 })
        }

        // Get the link's password hash
        const { data: link, error } = await supabase
            .from('bio_links')
            .select('id, url, password_hash, start_date, end_date, bio_pages!inner(is_active)')
            .eq('id', link_id)
            .eq('is_active', true)
            .eq('bio_pages.is_active', true)
            .single()

        if (error || !link) {
            return NextResponse.json({ error: 'Link not found' }, { status: 404 })
        }

        if (!link.password_hash) {
            return NextResponse.json({ error: 'This link is not password protected' }, { status: 400 })
        }

        const now = Date.now()
        if ((link.start_date && Date.parse(link.start_date) > now) ||
            (link.end_date && Date.parse(link.end_date) <= now)) {
            return NextResponse.json({ error: 'Link not found' }, { status: 404 })
        }

        if (!await verifyLinkPassword(password, link.password_hash)) {
            return NextResponse.json({ error: 'Incorrect password' }, { status: 401 })
        }

        if (!link.password_hash.startsWith('scrypt:')) {
            await supabase.from('bio_links')
                .update({ password_hash: await hashLinkPassword(password) })
                .eq('id', link.id).eq('password_hash', link.password_hash)
        }

        return NextResponse.json({ success: true, url: link.url })
    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
