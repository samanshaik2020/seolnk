import { NextResponse } from 'next/server'
import { requireApiUser } from '@/lib/api-auth'
import { bioUsernameError, isBioUsername } from '@/lib/bio-username'
import { supabaseAdmin } from '@/lib/supabase-admin'

export async function GET(request: Request) {
    const auth = await requireApiUser(request)
    if (auth.error) return auth.error

    const { searchParams } = new URL(request.url)
    const username = searchParams.get('username')
    if (!isBioUsername(username)) {
        return NextResponse.json({ error: bioUsernameError }, { status: 400 })
    }

    // Unpublished pages still reserve their names. Only return the availability result.
    const { data, error } = await supabaseAdmin.from('bio_pages')
        .select('id, user_id')
        .eq('username', username.toLowerCase())
        .maybeSingle()

    if (error) {
        console.error('Bio username availability failed:', error.code)
        return NextResponse.json({ error: 'Couldn’t check username availability.' }, { status: 503 })
    }

    const ownPage = data && data.user_id === auth.user.id && data.id === searchParams.get('page_id')
    return NextResponse.json({ available: !data || Boolean(ownPage) }, {
        headers: { 'Cache-Control': 'private, no-store' },
    })
}
