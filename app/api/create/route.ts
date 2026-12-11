import { requireApiUser, validateCampaign } from '@/lib/api-auth'
import { NextResponse } from 'next/server'
import { nanoid } from 'nanoid'
import { isHttpUrl } from '@/lib/http-url'
import { checkUrlSafety, getThreatDescription } from '@/lib/safe-browsing'

function imageDimension(value: unknown, fallback: number) {
    return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 32768 ? value : fallback
}

export async function POST(request: Request) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: supabase, user: { id: user_id } } = auth

        const { title, description, imageUrl, originalUrl, imageWidth, imageHeight, campaign_id } = await request.json()

        const campaignError = await validateCampaign(supabase, campaign_id, user_id)
        if (campaignError) return campaignError

        // Check URL safety before proceeding
        const safetyCheck = await checkUrlSafety(originalUrl)
        if (!safetyCheck.safe) {
            const threatType = safetyCheck.threats[0]?.threatType || 'UNKNOWN'
            return NextResponse.json({
                error: 'Unsafe URL detected',
                message: getThreatDescription(threatType),
                threatType
            }, { status: 400 })
        }

        if (!isHttpUrl(imageUrl)) {
            return NextResponse.json({ error: 'Enter a valid image URL' }, { status: 400 })
        }

        const slug = nanoid(8) // Generate a short 8-char slug

        const { data, error } = await supabase
            .from('cards')
            .insert([
                {
                    title,
                    description,
                    image_url: imageUrl,
                    slug,
                    image_width: imageDimension(imageWidth, 1200),
                    image_height: imageDimension(imageHeight, 630),
                    original_url: originalUrl,
                    user_id,
                    campaign_id: campaign_id || null,
                },
            ])
            .select()
            .single()

        if (error) {
            console.error('Supabase error:', error)
            return NextResponse.json({ error: error.message }, { status: 500 })
        }

        return NextResponse.json({ slug: data.slug, id: data.id })
    } catch (error) {
        console.error('Server error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: supabase, user: { id: user_id } } = auth

        const { id, title, description, imageUrl, originalUrl, imageWidth, imageHeight, campaign_id } = await request.json()

        const campaignError = await validateCampaign(supabase, campaign_id, user_id)
        if (campaignError) return campaignError

        if (!id) {
            return NextResponse.json({ error: 'ID is required' }, { status: 400 })
        }

        // Check URL safety before proceeding
        const safetyCheck = await checkUrlSafety(originalUrl)
        if (!safetyCheck.safe) {
            const threatType = safetyCheck.threats[0]?.threatType || 'UNKNOWN'
            return NextResponse.json({
                error: 'Unsafe URL detected',
                message: getThreatDescription(threatType),
                threatType
            }, { status: 400 })
        }

        if (!isHttpUrl(imageUrl)) {
            return NextResponse.json({ error: 'Enter a valid image URL' }, { status: 400 })
        }

        const { data, error } = await supabase
            .from('cards')
            .update({
                title,
                description,
                image_url: imageUrl,
                image_width: imageDimension(imageWidth, 1200),
                image_height: imageDimension(imageHeight, 630),
                original_url: originalUrl,
                campaign_id: campaign_id || null,
            })
            .eq('id', id)
            .eq('user_id', user_id) // Ensure ownership
            .select()
            .single()

        if (error) {
            console.error('Supabase error:', error)
            return NextResponse.json({ error: error.message }, { status: 500 })
        }

        return NextResponse.json({ slug: data.slug })
    } catch (error) {
        console.error('Server error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
