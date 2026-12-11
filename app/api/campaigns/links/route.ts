import { protectedLinkFields } from '@/lib/protected-links'
import { requireApiUser, validateCampaign } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// POST - Assign links to a campaign
export async function POST(request: NextRequest) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: supabase, user: { id: user_id } } = auth

        const body = await request.json()
        const { link_ids, link_type, campaign_id } = body

        const campaignError = await validateCampaign(supabase, campaign_id, user_id)
        if (campaignError) return campaignError

        if (!Array.isArray(link_ids) || !link_ids.length || link_ids.length > 100 ||
            !link_ids.every(id => typeof id === 'string') || typeof link_type !== 'string') {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        // Map link_type to table name
        const tableMap: Record<string, string> = {
            'cards': 'cards',
            'rotators': 'rotators',
            'expiring': 'expiring_links',
            'protected': 'password_protected_links',
            'aliases': 'custom_aliases',
        }

        const tableName = Object.hasOwn(tableMap, link_type) ? tableMap[link_type] : undefined
        if (!tableName) {
            return NextResponse.json({ error: 'Invalid link type' }, { status: 400 })
        }

        // Update links with campaign_id
        const { error } = await supabase
            .from(tableName)
            .update({ campaign_id: campaign_id || null })
            .in('id', link_ids)
            .eq('user_id', user_id)

        if (error) {
            console.error('Supabase error:', error)
            return NextResponse.json({ error: error.message }, { status: 500 })
        }

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// GET - Get links for a specific campaign
export async function GET(request: NextRequest) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: supabase, user: { id: userId } } = auth

        const { searchParams } = new URL(request.url)
        const campaignId = searchParams.get('campaign_id')

        if (campaignId !== 'uncategorized') {
            const campaignError = await validateCampaign(supabase, campaignId, userId)
            if (campaignError) return campaignError
        }

        const tables = ['cards', 'rotators', 'expiring_links', 'password_protected_links', 'custom_aliases'] as const
        const results = await Promise.all(tables.map(table => {
            const query = supabase.from(table)
                .select(table === 'password_protected_links' ? protectedLinkFields : '*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false })
            if (campaignId === 'uncategorized') return query.is('campaign_id', null)
            return campaignId ? query.eq('campaign_id', campaignId) : query
        }))
        if (results.some(result => result.error)) {
            return NextResponse.json({ error: 'Could not load campaign links' }, { status: 500 })
        }
        const [cards, rotators, expiring, protected_links, aliases] = results

        return NextResponse.json({
            cards: cards.data || [],
            rotators: rotators.data || [],
            expiring_links: expiring.data || [],
            protected_links: protected_links.data || [],
            custom_aliases: aliases.data || [],
        })
    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
