import { supabaseAdmin } from '@/lib/supabase-admin'
import { bioLinkData } from '@/lib/bio-link-data'

interface BioLinkRow {
    id: string
    title: string
    url: string
    is_active: boolean
    icon?: string | null
    icon_type?: string | null
    thumbnail_url?: string | null
    animation?: string | null
    button_style?: string | null
    order_index?: number | null
    clicks?: number | null
    start_date?: string | null
    end_date?: string | null
    sensitive_content?: boolean | null
    password_hash?: string | null
    type?: string | null
}

interface BioPageRow {
    id: string
    username: string
    title: string
    description: string | null
    avatar_url: string | null
    theme: string | null
    theme_config: Record<string, string> | null
    social_links: Record<string, string> | null
    seo_title: string | null
    seo_description: string | null
    show_branding: boolean | null
    sensitive_content?: boolean | null
    is_verified?: boolean | null
    bio_links: BioLinkRow[]
}

export async function getPublicBioPage(username: string) {
    // The live project may have been created before the optional bio fields were added.
    const { data, error } = await supabaseAdmin
        .from('bio_pages')
        .select('*, bio_links (*)')
        .eq('username', username.toLowerCase())
        .eq('is_active', true)
        .maybeSingle<BioPageRow>()

    if (error || !data) return { bioPage: null, error }

    const links = (data.bio_links ?? [])
        .filter(link => link.is_active)
        .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
        .map(link => {
            const { url, has_password } = bioLinkData(link, true)
            return {
                id: link.id,
                title: link.title,
                url,
                has_password,
                icon: link.icon ?? null,
                icon_type: link.icon_type ?? 'emoji',
                thumbnail_url: link.thumbnail_url ?? null,
                animation: link.animation ?? 'none',
                button_style: link.button_style ?? 'default',
                is_active: link.is_active,
                order_index: link.order_index ?? 0,
                clicks: link.clicks ?? 0,
                start_date: link.start_date ?? null,
                end_date: link.end_date ?? null,
                sensitive_content: link.sensitive_content === true,
                type: link.type ?? 'link',
            }
        })

    return {
        error: null,
        bioPage: {
            id: data.id,
            username: data.username,
            title: data.title,
            description: data.description,
            avatar_url: data.avatar_url,
            theme: data.theme ?? 'default',
            theme_config: data.theme_config ?? {},
            social_links: data.social_links ?? {},
            seo_title: data.seo_title,
            seo_description: data.seo_description,
            show_branding: data.show_branding !== false,
            sensitive_content: data.sensitive_content === true,
            is_verified: data.is_verified === true,
            bio_links: links,
        },
    }
}
