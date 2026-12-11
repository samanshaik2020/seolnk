import { bioLinkData, type LinkSecrets } from '@/lib/bio-link-data'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireApiUser } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// GET - Get bio pages for a user or a single bio page by username
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const username = searchParams.get('username')
        const id = searchParams.get('id')

        if (username) {
            // Get single bio page by username (public)
            const { data, error } = await supabaseAdmin
                .from('bio_pages')
                .select(`
                    id, username, title, description, avatar_url, theme, theme_config,
                    social_links, seo_title, seo_description, show_branding, sensitive_content, is_verified,
                    bio_links (id, title, url, icon, icon_type, thumbnail_url, animation, button_style,
                               is_active, order_index, clicks, start_date, end_date, sensitive_content, password_hash, type)
                `)
                .eq('username', username)
                .eq('is_active', true)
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
                data.bio_links = data.bio_links
                    .filter((link: { is_active: boolean }) => link.is_active)
                    .sort((a: { order_index: number }, b: { order_index: number }) => a.order_index - b.order_index)
            }

            return NextResponse.json({ bioPage: { ...data, bio_links: (data.bio_links || []).map((link: LinkSecrets) => bioLinkData(link, true)) } })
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

        if (typeof username !== 'string' || !title) {
            return NextResponse.json({ error: 'Username and title are required' }, { status: 400 })
        }

        // Validate username format (alphanumeric, underscores, hyphens)
        const usernameRegex = /^[a-zA-Z0-9_-]+$/
        if (!usernameRegex.test(username)) {
            return NextResponse.json({
                error: 'Username can only contain letters, numbers, underscores, and hyphens'
            }, { status: 400 })
        }

        if (username.length < 3 || username.length > 30) {
            return NextResponse.json({
                error: 'Username must be between 3 and 30 characters'
            }, { status: 400 })
        }

        // Check if username is taken
        const { data: existing } = await supabaseAdmin
            .from('bio_pages')
            .select('id')
            .eq('username', username.toLowerCase())
            .single()

        if (existing) {
            return NextResponse.json({ error: 'Username is already taken' }, { status: 409 })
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
                sensitive_content: sensitive_content === true
            })
            .select()
            .single()

        if (error) {
            console.error('Supabase error:', error)
            return NextResponse.json({ error: error.message }, { status: 500 })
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
            // Validate and check username uniqueness if changing
            const usernameRegex = /^[a-zA-Z0-9_-]+$/
            if (!usernameRegex.test(username)) {
                return NextResponse.json({
                    error: 'Username can only contain letters, numbers, underscores, and hyphens'
                }, { status: 400 })
            }

            const { data: existing } = await supabaseAdmin
                .from('bio_pages')
                .select('id')
                .eq('username', username.toLowerCase())
                .neq('id', id)
                .single()

            if (existing) {
                return NextResponse.json({ error: 'Username is already taken' }, { status: 409 })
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

        const { data, error } = await supabase
            .from('bio_pages')
            .update(updateData)
            .eq('id', id)
            .eq('user_id', user_id)
            .select()
            .single()

        if (error) {
            console.error('Supabase error:', error)
            return NextResponse.json({ error: error.message }, { status: 500 })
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
