import { bioLinkData, type LinkSecrets } from '@/lib/bio-link-data'
import { requireApiUser } from '@/lib/api-auth'
import { bioUsernameError, isBioUsername } from '@/lib/bio-username'
import { getPublicBioPage } from '@/lib/public-bio-page'
import { NextRequest, NextResponse } from 'next/server'

// GET - Get bio pages for a user or a single bio page by username
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const username = searchParams.get('username')
        const id = searchParams.get('id')

        if (username !== null) {
            if (!isBioUsername(username)) {
                return NextResponse.json({ error: bioUsernameError }, { status: 400 })
            }
            const { bioPage, error } = await getPublicBioPage(username)
            if (error) {
                console.error('Public bio page lookup failed:', error.code)
                return NextResponse.json({ error: 'Couldn’t load the bio page.' }, { status: 503 })
            }
            if (!bioPage) {
                return NextResponse.json({ error: 'Bio page not found' }, { status: 404 })
            }
            return NextResponse.json({ bioPage })
        }

        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: userDb, user: { id: userId } } = auth

        if (id) {
            // Get single bio page by ID (for editing)
            const { data, error } = await userDb
                .from('bio_pages')
                .select(`
                    *,
                    bio_links (*)
                `)
                .eq('id', id)
                .eq('user_id', userId)
                .single()

            if (error) {
                if (error.code === 'PGRST116') {
                    return NextResponse.json({ error: 'Bio page not found' }, { status: 404 })
                }
                console.error('Supabase error:', error)
                return NextResponse.json({ error: error.message }, { status: 500 })
            }

            // Sort bio_links by order_index
            if (data.bio_links) {
                data.bio_links = data.bio_links.sort((a: { order_index: number }, b: { order_index: number }) => a.order_index - b.order_index)
            }

            return NextResponse.json({ bioPage: { ...data, bio_links: (data.bio_links || []).map((link: LinkSecrets) => bioLinkData(link)) } })
        }

        // Get all bio pages for user
        const { data, error } = await userDb
            .from('bio_pages')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })

        if (error) {
            console.error('Supabase error:', error)
            return NextResponse.json({ error: error.message }, { status: 500 })
        }

        return NextResponse.json({ bioPages: data })
    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// POST - Create a new bio page
export async function POST(request: NextRequest) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: supabase, user: { id: user_id } } = auth

        const body = await request.json()
        const {
            username,
            title,
            description,
            avatar_url,
            theme,
            theme_config,
            social_links,
            seo_title,
            seo_description,
            show_branding,
            is_active,
            sensitive_content
        } = body

        if (!username || !title) {
            return NextResponse.json({ error: 'Username and title are required' }, { status: 400 })
        }
        if (!isBioUsername(username)) {
            return NextResponse.json({ error: bioUsernameError }, { status: 400 })
        }

        const { data, error } = await supabase
            .from('bio_pages')
            .insert({
                user_id,
                username: username.toLowerCase(),
                title,
                description: description || null,
                avatar_url: avatar_url || null,
                theme: theme || 'default',
                theme_config: theme_config || {},
                social_links: social_links || {},
                seo_title: seo_title || null,
                seo_description: seo_description || null,
                show_branding: show_branding !== false,
                is_active: is_active !== false,
                ...(sensitive_content === true ? { sensitive_content: true } : {}),
            })
            .select()
            .single()

        if (error) {
            if (error.code === '23505') {
                return NextResponse.json({ error: 'Username is already taken' }, { status: 409 })
            }
            if (error.code === 'PGRST204') {
                return NextResponse.json({ error: 'This bio page feature requires the bio database upgrade.' }, { status: 503 })
            }
            console.error('Bio page creation failed:', error.code)
            return NextResponse.json({ error: 'Couldn’t create the bio page.' }, { status: 500 })
        }

        return NextResponse.json({ bioPage: data })
    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// PUT - Update a bio page
export async function PUT(request: NextRequest) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: supabase, user: { id: user_id } } = auth

        const body = await request.json()
        const {
            id,
            username,
            title,
            description,
            avatar_url,
            theme,
            theme_config,
            social_links,
            seo_title,
            seo_description,
            show_branding,
            is_active,
            sensitive_content
        } = body

        if (!id) {
            return NextResponse.json({ error: 'Bio page ID is required' }, { status: 400 })
        }

        const updateData: Record<string, unknown> = {
            updated_at: new Date().toISOString()
        }

        if (username !== undefined) {
            if (!isBioUsername(username)) {
                return NextResponse.json({ error: bioUsernameError }, { status: 400 })
            }

            updateData.username = username.toLowerCase()
        }

        if (title !== undefined) updateData.title = title
        if (description !== undefined) updateData.description = description
        if (avatar_url !== undefined) updateData.avatar_url = avatar_url
        if (theme !== undefined) updateData.theme = theme
        if (theme_config !== undefined) updateData.theme_config = theme_config
        if (social_links !== undefined) updateData.social_links = social_links
        if (seo_title !== undefined) updateData.seo_title = seo_title
        if (seo_description !== undefined) updateData.seo_description = seo_description
        if (show_branding !== undefined) updateData.show_branding = show_branding
        if (is_active !== undefined) updateData.is_active = is_active
        if (sensitive_content !== undefined) updateData.sensitive_content = sensitive_content === true

        const updatePage = () => supabase
            .from('bio_pages')
            .update(updateData)
            .eq('id', id)
            .eq('user_id', user_id)
            .select()
            .single()

        let result = await updatePage()
        // An older table already treats pages without this optional column as non-sensitive.
        if (result.error?.code === 'PGRST204' &&
            result.error.message.includes("'sensitive_content'") && updateData.sensitive_content === false) {
            delete updateData.sensitive_content
            result = await updatePage()
        }

        const { data, error } = result
        if (error) {
            if (error.code === '23505') {
                return NextResponse.json({ error: 'Username is already taken' }, { status: 409 })
            }
            if (error.code === 'PGRST116') {
                return NextResponse.json({ error: 'Bio page not found' }, { status: 404 })
            }
            if (error.code === 'PGRST204') {
                return NextResponse.json({ error: 'This bio page feature requires the bio database upgrade.' }, { status: 503 })
            }
            console.error('Bio page update failed:', error.code)
            return NextResponse.json({ error: 'Couldn’t update the bio page.' }, { status: 500 })
        }

        return NextResponse.json({ bioPage: data })
    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// DELETE - Delete a bio page
export async function DELETE(request: NextRequest) {
    try {
        const auth = await requireApiUser(request)
        if (auth.error) return auth.error
        const { db: supabase, user: { id: userId } } = auth

        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) {
            return NextResponse.json({ error: 'Bio page ID are required' }, { status: 400 })
        }

        const { error } = await supabase
            .from('bio_pages')
            .delete()
            .eq('id', id)
            .eq('user_id', userId)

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
