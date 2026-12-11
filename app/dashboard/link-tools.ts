import { Clock, Link2, LockKeyhole, Repeat2, Zap, type LucideIcon } from 'lucide-react'
import { protectedLinkFields } from '@/lib/protected-links'
import { supabase } from '@/lib/supabase'

export type LinkTab = 'links' | 'rotators' | 'expiring' | 'protected' | 'aliases'

export interface SavedLink {
    id: string
    created_at: string
    title: string | null
    slug?: string
    alias?: string
    original_url?: string | null
    description?: string | null
    image_url?: string | null
    is_active?: boolean | null
    is_locked?: boolean | null
    expires_at?: string | null
    click_count?: number | null
}

interface LinkTool {
    tab: LinkTab
    title: string
    singular: string
    description: string
    icon: LucideIcon
    iconStyle: string
    table: string
    fields: string
    createPath: string
    publicPath: string
    analyticsPath?: string
}

export const linkTools: LinkTool[] = [
    {
        tab: 'links',
        title: 'Preview links',
        singular: 'preview link',
        description: 'Customize the image and text that appear when you share a link.',
        icon: Link2,
        iconStyle: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
        table: 'cards',
        fields: 'id, created_at, title, slug, original_url, description, image_url',
        createPath: '/create/preview',
        publicPath: '/p',
        analyticsPath: '/analytics/preview',
    },
    {
        tab: 'rotators',
        title: 'URL rotators',
        singular: 'rotator',
        description: 'Send visitors to different destinations from one link.',
        icon: Repeat2,
        iconStyle: 'bg-blue-50 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300',
        table: 'rotators',
        fields: 'id, created_at, title, slug',
        createPath: '/create/rotator',
        publicPath: '/r',
        analyticsPath: '/analytics/rotator',
    },
    {
        tab: 'expiring',
        title: 'Expiring links',
        singular: 'expiring link',
        description: 'Set a deadline for offers, downloads, and other time-sensitive links.',
        icon: Clock,
        iconStyle: 'bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
        table: 'expiring_links',
        fields: 'id, created_at, title, slug, original_url, expires_at, is_active',
        createPath: '/create/expiring',
        publicPath: '/e',
    },
    {
        tab: 'protected',
        title: 'Protected links',
        singular: 'protected link',
        description: 'Require a password before visitors can open a destination.',
        icon: LockKeyhole,
        iconStyle: 'bg-violet-50 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300',
        table: 'password_protected_links',
        fields: protectedLinkFields,
        createPath: '/create/protected',
        publicPath: '/s',
        analyticsPath: '/analytics/protected',
    },
    {
        tab: 'aliases',
        title: 'Custom aliases',
        singular: 'alias',
        description: 'Use memorable short names for your destinations.',
        icon: Zap,
        iconStyle: 'bg-rose-50 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
        table: 'custom_aliases',
        fields: 'id, created_at, title, alias, original_url, expires_at, is_active, is_locked, click_count',
        createPath: '/create/alias',
        publicPath: '/a',
        analyticsPath: '/analytics/alias',
    },
]

export type LinkCollections = Partial<Record<LinkTab, { links: SavedLink[]; failed: boolean }>>

export async function loadLinkCollections(userId: string): Promise<LinkCollections> {
    const results = await Promise.all(linkTools.map(async tool => {
        const { data, error } = await supabase
            .from(tool.table)
            .select(tool.fields)
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .overrideTypes<SavedLink[], { merge: false }>()

        return [tool.tab, { links: data ?? [], failed: Boolean(error) }] as const
    }))
    return Object.fromEntries(results)
}

export function linkTitle(link: SavedLink) {
    return link.title?.trim() || link.alias || link.slug || 'Untitled link'
}

export function destinationHost(value?: string | null) {
    if (!value) return null
    try {
        return new URL(value).hostname || null
    } catch {
        return null
    }
}
