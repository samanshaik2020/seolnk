import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'

const fieldLimits = { name: 100, email: 254, subject: 100, message: 5000 } as const
const fields = Object.keys(fieldLimits) as (keyof typeof fieldLimits)[]

export async function POST(request: Request) {
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
        return NextResponse.json({ error: 'Enter your contact details and message.' }, { status: 400 })
    }

    const values = fields.map(field => typeof body[field] === 'string' ? body[field].trim() : '')
    if (values.some((value, index) => !value || value.length > fieldLimits[fields[index]])) {
        return NextResponse.json({ error: 'Complete every field within its character limit.' }, { status: 400 })
    }

    const [name, email, subject, message] = values
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
    }

    const { error } = await supabaseAdmin.from('contact_messages').insert({ name, email, subject, message })
    if (error) {
        console.error('Contact message could not be saved:', error.code)
        return NextResponse.json({ error: 'We couldn’t save your message. Please try again or email support.' }, { status: 503 })
    }

    return NextResponse.json({ success: true }, { status: 201 })
}
