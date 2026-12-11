import { requireApiUser, validateCampaign } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'
import { nanoid } from 'nanoid'
import { checkUrlSafety, getThreatDescription } from '@/lib/safe-browsing'

export async function POST(request: NextRequest) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: supabase, user: { id: user_id } } = auth

        const body = await request.json()
        const { title, original_url, expires_at, campaign_id } = body

        const campaignError = await validateCampaign(supabase, campaign_id, user_id)
        if (campaignError) return campaignError

        if (!original_url || !expires_at) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        // Check URL safety before proceeding
        const safetyCheck = await checkUrlSafety(original_url)
        if (!safetyCheck.safe) {
            const threatType = safetyCheck.threats[0]?.threatType || 'UNKNOWN'
            return NextResponse.json({
                error: 'Unsafe URL detected',
                message: getThreatDescription(threatType),
                threatType
            }, { status: 400 })
        }

        const slug = nanoid(8)

        const { data, error } = await supabase
            .from('expiring_links')
            .insert({
                slug,
                title: title || null,
                original_url,
                expires_at,
                user_id,
                is_active: true,
                campaign_id: campaign_id || null
            })
            .select()
            .single()

        if (error) {
            console.error('Supabase error:', error)
            return NextResponse.json({ error: error.message }, { status: 500 })
        }

        return NextResponse.json({ slug: data.slug, id: data.id })
    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

export async function PUT(request: NextRequest) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: supabase, user: { id: user_id } } = auth

        const body = await request.json()
        const { id, title, original_url, expires_at, campaign_id } = body

        const campaignError = await validateCampaign(supabase, campaign_id, user_id)
        if (campaignError) return campaignError

        if (!id || !original_url || !expires_at) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        // Check URL safety before proceeding
        const safetyCheck = await checkUrlSafety(original_url)
        if (!safetyCheck.safe) {
            const threatType = safetyCheck.threats[0]?.threatType || 'UNKNOWN'
            return NextResponse.json({
                error: 'Unsafe URL detected',
                message: getThreatDescription(threatType),
                threatType
            }, { status: 400 })
        }

        const { data, error } = await supabase
            .from('expiring_links')
            .update({
                title: title || null,
                original_url,
                expires_at,
                campaign_id: campaign_id || null,
            })
            .eq('id', id)
            .eq('user_id', user_id)
            .select()
            .single()

        if (error) {
            console.error('Supabase error:', error)
            return NextResponse.json({ error: error.message }, { status: 500 })
        }

        return NextResponse.json({ slug: data.slug })
    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
