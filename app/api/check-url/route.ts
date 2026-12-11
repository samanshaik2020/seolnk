import { NextResponse } from 'next/server'
import { requireApiUser } from '@/lib/api-auth'
import { checkMultipleUrlsSafety, checkUrlSafety } from '@/lib/safe-browsing'

export async function POST(request: Request) {
    const auth = await requireApiUser(request)
    if (auth.error) return auth.error
    const body = await request.json().catch(() => null)
    if (typeof body?.urlToCheck !== 'string') {
        return NextResponse.json({ error: 'A URL is required' }, { status: 400 })
    }
    const result = await checkUrlSafety(body.urlToCheck)
    return NextResponse.json({ ...result, safe: result.warning ? null : result.safe })
}

export async function PUT(request: Request) {
    const auth = await requireApiUser(request)
    if (auth.error) return auth.error
    const body = await request.json().catch(() => null)
    if (!Array.isArray(body?.urls) || body.urls.length === 0 || body.urls.length > 50) {
        return NextResponse.json({ error: 'Enter between 1 and 50 URLs' }, { status: 400 })
    }
    const result = await checkMultipleUrlsSafety(body.urls)
    return NextResponse.json({ ...result, safe: result.warning ? null : result.allSafe })
}
