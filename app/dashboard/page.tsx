'use client'

import { Suspense, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
    BarChart3, Check, Copy, FolderOpen, Link2, Loader2, Menu, Pencil, Plus,
    Search, Trash2, UserRound, X,
} from 'lucide-react'
import AuthButton from '@/components/AuthButton'
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import {
    destinationHost, linkTitle, linkTools, loadLinkCollections,
    type LinkCollections, type LinkTab, type SavedLink,
} from './link-tools'

const workspaceLinks = [
    { href: '/bio-links', title: 'Bio pages', icon: UserRound },
    { href: '/campaigns', title: 'Campaigns', icon: FolderOpen },
]

const statusStyles = {
    Active: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    Protected: 'bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
    Locked: 'bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    Paused: 'bg-muted text-muted-foreground',
    Expired: 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
}

const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
const expiryFormat = new Intl.DateTimeFormat(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
})
const listColumns = 'md:grid-cols-[minmax(0,1fr)_10rem_10.5rem]'

function LibraryNavigation({ active, collections, onNavigate }: {
    active: LinkTab
    collections: LinkCollections | null
    onNavigate?: () => void
}) {
    return (
        <nav aria-label="Dashboard navigation" className="space-y-6">
            <div>
                <h2 className="px-3 pb-2 text-xs font-medium text-muted-foreground">Link tools</h2>
                <div className="space-y-1">
                    {linkTools.map(tool => {
                        const selected = tool.tab === active
                        const collection = collections?.[tool.tab]
                        return (
                            <Link
                                key={tool.tab}
                                href={`/dashboard?tab=${tool.tab}`}
                                onClick={onNavigate}
                                aria-current={selected ? 'page' : undefined}
                                className={cn(
                                    'flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
                                    selected
                                        ? 'bg-emerald-50 text-emerald-950 dark:bg-emerald-950/70 dark:text-emerald-200'
                                        : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                                )}
                            >
                                <tool.icon aria-hidden="true" className="size-4 shrink-0" />
                                <span className="flex-1">{tool.title}</span>
                                {collection && !collection.failed && (
                                    <span className="text-xs tabular-nums opacity-75">{collection.links.length}</span>
                                )}
                            </Link>
                        )
                    })}
                </div>
            </div>
            <div className="border-t pt-5">
                <h2 className="px-3 pb-2 text-xs font-medium text-muted-foreground">Workspace</h2>
                <div className="space-y-1">
                    {workspaceLinks.map(item => (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                            <item.icon aria-hidden="true" className="size-4" />
                            {item.title}
                        </Link>
                    ))}
                </div>
            </div>
        </nav>
    )
}

function getStatus(link: SavedLink, tab: LinkTab, expired: boolean) {
    if (expired) return 'Expired'
    if (link.is_active === false) return 'Paused'
    if (link.is_locked) return 'Locked'
    if (tab === 'protected') return 'Protected'
    if (tab === 'expiring' || tab === 'aliases') return 'Active'
    return null
}

function DashboardContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const tool = linkTools.find(item => item.tab === searchParams.get('tab')) ?? linkTools[0]
    const [userId, setUserId] = useState<string | null>(null)
    const [collections, setCollections] = useState<LinkCollections | null>(null)
    const [loadError, setLoadError] = useState(false)
    const [loadAttempt, setLoadAttempt] = useState(0)
    const [searchByTab, setSearchByTab] = useState<Partial<Record<LinkTab, string>>>({})
    const [menuOpen, setMenuOpen] = useState(false)
    const [copiedPath, setCopiedPath] = useState<string | null>(null)
    const [clipboardError, setClipboardError] = useState(false)
    const [pendingDelete, setPendingDelete] = useState<{ link: SavedLink; tab: LinkTab } | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState(false)
    const [now, setNow] = useState(Date.now)

    useEffect(() => {
        let current = true

        async function load() {
            try {
                const { data: { user }, error } = await supabase.auth.getUser()
                if (!current) return
                if (error || !user) {
                    router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`)
                    return
                }

                const result = await loadLinkCollections(user.id)
                if (current) {
                    setUserId(user.id)
                    setCollections(result)
                }
            } catch {
                if (current) setLoadError(true)
            }
        }

        void load()
        return () => { current = false }
    }, [loadAttempt, router])

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 30_000)
        return () => window.clearInterval(timer)
    }, [])

    useEffect(() => {
        if (!copiedPath) return
        const timer = window.setTimeout(() => setCopiedPath(null), 2000)
        return () => window.clearTimeout(timer)
    }, [copiedPath])

    const collection = collections?.[tool.tab]
    const links = collection?.links ?? []
    const search = searchByTab[tool.tab] ?? ''
    const query = search.trim().toLowerCase()
    const visibleLinks = query
        ? links.filter(link => [linkTitle(link), link.original_url, link.description, `${tool.publicPath}/${link.alias ?? link.slug}`]
            .some(value => value?.toLowerCase().includes(query)))
        : links
    const loading = collections === null && !loadError
    const failed = loadError || collection?.failed
    const partial = collections && Object.values(collections).some(result => result.failed)
    const total = Object.values(collections ?? {}).reduce((count, result) => count + result.links.length, 0)

    const updateSearch = (value: string) => {
        setSearchByTab(previous => ({ ...previous, [tool.tab]: value }))
    }

    const retry = () => {
        setCollections(null)
        setLoadError(false)
        setLoadAttempt(attempt => attempt + 1)
    }

    const copyLink = async (path: string) => {
        setClipboardError(false)
        try {
            await navigator.clipboard.writeText(new URL(path, window.location.origin).href)
            setCopiedPath(path)
        } catch {
            setClipboardError(true)
        }
    }

    const deleteLink = async () => {
        if (!pendingDelete || deleting || !userId) return
        const selection = pendingDelete
        const selectedTool = linkTools.find(item => item.tab === selection.tab)
        if (!selectedTool) return

        setDeleting(true)
        setDeleteError(false)
        try {
            const { data, error } = await supabase.from(selectedTool.table)
                .delete()
                .eq('id', selection.link.id)
                .eq('user_id', userId)
                .select('id')
                .maybeSingle()

            if (error || !data) {
                setDeleteError(true)
                return
            }

            setCollections(previous => {
                const result = previous?.[selection.tab]
                if (!result) return previous
                const remaining = result.links.filter(link => link.id !== selection.link.id)
                return { ...previous, [selection.tab]: { ...result, links: remaining } }
            })
            setPendingDelete(null)
        } catch {
            setDeleteError(true)
        } finally {
            setDeleting(false)
        }
    }

    return (
        <div className="min-h-screen bg-[#f6f8f5] dark:bg-background">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b bg-card px-4 sm:px-6">
                <div className="flex items-center gap-3 sm:gap-5">
                    <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Open dashboard navigation">
                                <Menu aria-hidden="true" />
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-xl">
                            <DialogTitle>Dashboard navigation</DialogTitle>
                            <DialogDescription className="sr-only">Choose a link tool or workspace page.</DialogDescription>
                            <LibraryNavigation active={tool.tab} collections={collections} onNavigate={() => setMenuOpen(false)} />
                        </DialogContent>
                    </Dialog>
                    <Link href="/" className="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2">
                        <span className="grid size-8 place-items-center rounded-lg bg-[#174b38] text-white">
                            <Link2 aria-hidden="true" className="size-5" />
                        </span>
                        <span className="text-lg font-semibold tracking-tight">SEOLnk</span>
                    </Link>
                    <span className="hidden border-l pl-5 text-sm text-muted-foreground sm:block">Dashboard</span>
                </div>
                <AuthButton showDashboardLink={false} />
            </header>

            <div className="mx-auto flex min-h-[calc(100dvh-4rem)]">
                <aside className="hidden h-[calc(100dvh-4rem)] w-56 shrink-0 overflow-y-auto border-r bg-card px-4 py-7 lg:sticky lg:top-16 lg:block">
                    <LibraryNavigation active={tool.tab} collections={collections} />
                </aside>

                <main className="min-w-0 flex-1 px-4 py-7 sm:px-8 sm:py-9 xl:px-12">
                    <div className="mx-auto max-w-6xl">
                        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                            <div>
                                <h1 className="text-3xl font-semibold leading-tight tracking-[-0.045em] sm:text-[2.5rem]">Link library</h1>
                                <p className="mt-1.5 text-sm text-muted-foreground">
                                    {loading ? 'Loading your links…' : failed || partial
                                        ? 'Some links couldn’t be loaded.'
                                        : `${total.toLocaleString()} saved ${total === 1 ? 'link' : 'links'} across your workspace`}
                                </p>
                            </div>
                            <Button asChild className="h-10 self-start bg-[#174b38] px-4 text-white shadow-xs hover:bg-[#123d2e] sm:self-end">
                                <Link href={tool.createPath}><Plus aria-hidden="true" /> New {tool.singular}</Link>
                            </Button>
                        </div>

                        <section aria-labelledby="link-collection-title" aria-busy={loading} className="overflow-hidden rounded-xl border bg-card shadow-xs">
                            <div className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                                <div className="flex min-w-0 items-center gap-3.5">
                                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-lg', tool.iconStyle)}>
                                        <tool.icon aria-hidden="true" className="size-5" />
                                    </span>
                                    <div className="min-w-0">
                                        <h2 id="link-collection-title" className="text-base font-semibold tracking-tight">{tool.title}</h2>
                                        <p className="mt-0.5 text-sm text-muted-foreground">{tool.description}</p>
                                    </div>
                                </div>
                                {(links.length > 0 || search) && !failed && (
                                    <div className="relative w-full sm:w-56 sm:shrink-0">
                                        <label htmlFor="link-search" className="sr-only">Search {tool.title.toLowerCase()}</label>
                                        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            id="link-search"
                                            type="search"
                                            value={search}
                                            onChange={event => updateSearch(event.target.value)}
                                            placeholder="Search links…"
                                            className="h-10 w-full rounded-lg border bg-background pr-9 pl-9 text-sm outline-none placeholder:text-muted-foreground focus:border-emerald-700 focus:ring-2 focus:ring-emerald-600/20 [&::-webkit-search-cancel-button]:appearance-none"
                                        />
                                        {search && (
                                            <button type="button" aria-label="Clear search" onClick={() => updateSearch('')} className="absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2">
                                                <X aria-hidden="true" className="size-4" />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>

                            {clipboardError && <p role="alert" className="border-t px-4 py-3 text-sm text-destructive sm:px-6">Couldn’t copy the link. Try again.</p>}
                            <p role="status" className="sr-only">{copiedPath ? 'Link copied' : ''}</p>

                            {loading ? (
                                <div role="status" className="flex min-h-52 items-center justify-center gap-2 border-t text-sm text-muted-foreground">
                                    <Loader2 aria-hidden="true" className="size-4 animate-spin" /> Loading links…
                                </div>
                            ) : failed ? (
                                <div role="alert" className="flex min-h-52 flex-col items-center justify-center gap-3 border-t px-5 text-center">
                                    <p className="font-medium">Couldn’t load {tool.title.toLowerCase()}.</p>
                                    <Button variant="outline" size="sm" onClick={retry}>Retry</Button>
                                </div>
                            ) : visibleLinks.length === 0 ? (
                                <div className="flex min-h-52 flex-col items-center justify-center border-t px-5 text-center">
                                    <span className="mb-3 grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
                                        {query ? <Search aria-hidden="true" className="size-4" /> : <Link2 aria-hidden="true" className="size-5" />}
                                    </span>
                                    <p className="text-sm font-medium">{query ? 'No matching links' : `No ${tool.title.toLowerCase()} yet`}</p>
                                    {query && <Button variant="link" size="sm" onClick={() => updateSearch('')}>Clear search</Button>}
                                </div>
                            ) : (
                                <>
                                    <div className={cn('hidden items-center gap-4 border-y bg-muted/50 px-6 py-2.5 text-xs font-medium text-muted-foreground md:grid', listColumns)}>
                                        <span>Link</span>
                                        <span>{tool.tab === 'links' || tool.tab === 'rotators' ? 'Created' : 'Status'}</span>
                                        <span className="text-right">Actions</span>
                                    </div>
                                    <ul aria-label={tool.title} className="divide-y border-t md:border-t-0">
                                        {visibleLinks.map(link => {
                                            const title = linkTitle(link)
                                            const slug = encodeURIComponent(link.alias ?? link.slug ?? '')
                                            const path = `${tool.publicPath}/${slug}`
                                            const host = destinationHost(link.original_url)
                                            const expiryTime = Date.parse(link.expires_at ?? '')
                                            const expired = expiryTime <= now
                                            const status = getStatus(link, tool.tab, expired)
                                            const copied = copiedPath === path
                                            const created = Date.parse(link.created_at)

                                            return (
                                                <li key={link.id} className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors hover:bg-muted/30 sm:px-6 md:gap-4', listColumns)}>
                                                    <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
                                                        {link.image_url && tool.tab === 'links' ? (
                                                            <div className={cn('relative grid h-10 w-13 shrink-0 place-items-center overflow-hidden rounded-lg', tool.iconStyle)}>
                                                                <tool.icon aria-hidden="true" className="size-4" />
                                                                <Image src={link.image_url} alt="" width={52} height={40} className="absolute inset-0 size-full object-cover" unoptimized />
                                                            </div>
                                                        ) : (
                                                            <div className={cn('grid h-10 w-13 shrink-0 place-items-center rounded-lg', tool.iconStyle)}>
                                                                <tool.icon aria-hidden="true" className="size-4" />
                                                            </div>
                                                        )}
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-semibold" title={link.description || title}>{title}</p>
                                                            <div className="mt-0.5 flex min-w-0 items-baseline gap-1.5 text-xs text-muted-foreground">
                                                                <span className="shrink-0 truncate font-mono max-w-[11rem]" title={path}>{path}</span>
                                                                {host && <><span aria-hidden="true">·</span><span className="truncate" title={link.original_url ?? undefined}>{host}</span></>}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="min-w-0 text-xs text-muted-foreground">
                                                        {status ? (
                                                            <div className="space-y-1">
                                                                <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', statusStyles[status])}>{status}</span>
                                                                {tool.tab === 'expiring' && Number.isFinite(expiryTime) && (
                                                                    <time dateTime={link.expires_at ?? undefined} className="block leading-snug">{expiryFormat.format(expiryTime)}</time>
                                                                )}
                                                                {tool.tab === 'aliases' && (
                                                                    <span className="block tabular-nums">{(link.click_count ?? 0).toLocaleString()} {link.click_count === 1 ? 'click' : 'clicks'}</span>
                                                                )}
                                                            </div>
                                                        ) : Number.isFinite(created) ? (
                                                            <time dateTime={link.created_at}>{dateFormat.format(created)}</time>
                                                        ) : '—'}
                                                    </div>

                                                    <div className="flex items-center justify-end gap-0.5 sm:gap-1">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            className={cn('min-w-[3.9rem]', copied && 'text-emerald-800 dark:text-emerald-300')}
                                                            aria-label={copied ? `${title} copied` : `Copy ${title}`}
                                                            disabled={!slug || (tool.tab === 'expiring' && expired)}
                                                            onClick={() => void copyLink(path)}
                                                        >
                                                            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                                                            {copied ? 'Copied' : 'Copy'}
                                                        </Button>
                                                        {!link.is_locked && (
                                                            <Button variant="ghost" size="icon-sm" asChild>
                                                                <Link href={`${tool.createPath}?edit=${encodeURIComponent(link.id)}`} aria-label={`Edit ${title}`} title="Edit">
                                                                    <Pencil aria-hidden="true" />
                                                                </Link>
                                                            </Button>
                                                        )}
                                                        {tool.analyticsPath && slug && (
                                                            <Button variant="ghost" size="icon-sm" asChild>
                                                                <Link href={`${tool.analyticsPath}/${slug}`} aria-label={`View analytics for ${title}`} title="Analytics">
                                                                    <BarChart3 aria-hidden="true" />
                                                                </Link>
                                                            </Button>
                                                        )}
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon-sm"
                                                            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                            title="Delete"
                                                            aria-label={`Delete ${title}`}
                                                            onClick={() => { setDeleteError(false); setPendingDelete({ link, tab: tool.tab }) }}
                                                        >
                                                            <Trash2 aria-hidden="true" />
                                                        </Button>
                                                    </div>
                                                </li>
                                            )
                                        })}
                                    </ul>
                                    {query && (
                                        <p className="border-t px-4 py-3 text-xs text-muted-foreground sm:px-6">
                                            {visibleLinks.length.toLocaleString()} of {links.length.toLocaleString()} links
                                        </p>
                                    )}
                                </>
                            )}
                        </section>
                    </div>
                </main>
            </div>

            <AlertDialog open={Boolean(pendingDelete)} onOpenChange={open => {
                if (!open && !deleting) setPendingDelete(null)
            }}>
                <AlertDialogContent className="w-[calc(100%-2rem)] rounded-xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete this link?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {pendingDelete && `“${linkTitle(pendingDelete.link)}” will be permanently deleted.`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {deleteError && <p role="alert" className="text-sm text-destructive">Couldn’t delete the link. Try again.</p>}
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={event => { event.preventDefault(); void deleteLink() }}
                        >
                            {deleting ? 'Deleting…' : 'Delete link'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

export default function DashboardPage() {
    return (
        <Suspense fallback={
            <div role="status" className="grid min-h-[60vh] place-items-center">
                <Loader2 aria-hidden="true" className="size-6 animate-spin" />
                <span className="sr-only">Loading dashboard…</span>
            </div>
        }>
            <DashboardContent />
        </Suspense>
    )
}
