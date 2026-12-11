import { NextResponse } from 'next/server'
import { nanoid } from 'nanoid'
import { requireApiUser, validateCampaign } from '@/lib/api-auth'
import { checkMultipleUrlsSafety, getThreatDescription } from '@/lib/safe-browsing'

async function save(request: Request, editing: boolean) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db, user } = auth
        const { id, title, urls, campaign_id } = await request.json()

        if (editing && typeof id !== 'string') {
            return NextResponse.json({ error: 'Rotator ID is required' }, { status: 400 })
        }

        if (!Array.isArray(urls) || urls.length === 0 || urls.length > 50) {
            return NextResponse.json({ error: 'Enter between 1 and 50 URLs' }, { status: 400 })
        }

        const campaignError = await validateCampaign(db, campaign_id, user.id)
        if (campaignError) return campaignError

        const safety = await checkMultipleUrlsSafety(urls)
        if (!safety.allSafe) {
            return NextResponse.json({
                error: getThreatDescription(safety.threats[0].threatType),
                unsafeUrls: safety.unsafeUrls,
                threats: safety.threats,
            }, { status: 400 })
        }

        const { data, error } = await db.rpc('save_rotator', {
            p_id: editing ? id : null,
            p_slug: editing ? null : nanoid(6),
            p_title: typeof title === 'string' && title.trim() ? title.trim() : 'Untitled Rotator',
            p_campaign_id: campaign_id || null,
            p_urls: urls,
        }).maybeSingle().overrideTypes<{ id: string; slug: string }, { merge: false }>()

        if (error) {
            console.error('Rotator could not be saved:', error)
            return NextResponse.json({ error: 'Could not save rotator' }, { status: 500 })
        }
        if (!data) return NextResponse.json({ error: 'Rotator not found' }, { status: 404 })

        return NextResponse.json({ slug: data.slug, rotator: data })
    } catch (error) {
        console.error('Rotator request failed:', error)
        return NextResponse.json({ error: 'Could not save rotator' }, { status: 500 })
    }
}

export function POST(request: Request) {
    return save(request, false)
}

export function PUT(request: Request) {
    return save(request, true)
}
