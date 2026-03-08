import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// POST - Verify password for a protected bio link
export async function POST(request: NextRequest) {
    try {
        const { link_id, password } = await request.json()

        if (!link_id || !password) {
            return NextResponse.json({ error: 'Link ID and password are required' }, { status: 400 })
        }

        // Get the link's password hash
        const { data: link, error } = await supabase
            .from('bio_links')
            .select('password_hash')
            .eq('id', link_id)
            .single()

        if (error || !link) {
            return NextResponse.json({ error: 'Link not found' }, { status: 404 })
        }

        if (!link.password_hash) {
            return NextResponse.json({ error: 'This link is not password protected' }, { status: 400 })
        }

        // Simple hash comparison (using the same simple hash function)
        // For production, you'd want to use bcrypt, but we keep it simple here
        const inputHash = await simpleHash(password)
        const isValid = inputHash === link.password_hash

        if (!isValid) {
            return NextResponse.json({ error: 'Incorrect password' }, { status: 401 })
        }

        // Return the link URL on success
        const { data: fullLink } = await supabase
            .from('bio_links')
            .select('url')
            .eq('id', link_id)
            .single()

        return NextResponse.json({ success: true, url: fullLink?.url })
    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// Simple hash function (consistent between client and server)
async function simpleHash(str: string): Promise<string> {
    const encoder = new TextEncoder()
    const data = encoder.encode(str)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}
