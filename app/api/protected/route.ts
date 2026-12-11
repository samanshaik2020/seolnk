import { requireApiUser, validateCampaign } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'
import { nanoid } from 'nanoid'
import { hashLinkPassword, isLinkPassword } from '@/lib/link-password'
import { checkUrlSafety, getThreatDescription } from '@/lib/safe-browsing'

export async function POST(request: NextRequest) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: supabase, user: { id: user_id } } = auth

        const body = await request.json()
        const { title, original_url, password, campaign_id } = body

        const campaignError = await validateCampaign(supabase, campaign_id, user_id)
        if (campaignError) return campaignError

        if (!original_url || !password) {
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

        if (!isLinkPassword(password)) {
            return NextResponse.json({ error: 'Use a password between 4 and 256 characters' }, { status: 400 })
        }

        const slug = nanoid(8)
        const password_hash = await hashLinkPassword(password)

        const { data, error } = await supabase
            .from('password_protected_links')
            .insert({
                slug,
                title: title || null,
                original_url,
                password_hash,
                user_id,
                is_active: true,
                campaign_id: campaign_id || null
            })
            .select('id, slug')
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
        const { id, title, original_url, password, campaign_id } = body

        const campaignError = await validateCampaign(supabase, campaign_id, user_id)
        if (campaignError) return campaignError

        if (!id || !original_url) {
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

        const updateData: Record<string, string | null> = {
            title: title || null,
            original_url,
            campaign_id: campaign_id || null,
        }

        // Only update password if provided
        if (password !== undefined) {
            if (!isLinkPassword(password)) {
                return NextResponse.json({ error: 'Use a password between 4 and 256 characters' }, { status: 400 })
            }
            updateData.password_hash = await hashLinkPassword(password)
        }

        const { data, error } = await supabase
            .from('password_protected_links')
            .update(updateData)
            .eq('id', id)
            .eq('user_id', user_id)
            .select('id, slug')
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
