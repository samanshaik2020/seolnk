'use client'

import { authenticatedFetch } from '@/lib/authenticated-fetch'
import { bioUsernameError, isBioUsername } from '@/lib/bio-username'

import { useEffect, useState, Suspense } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Loader2, Plus, Trash2, GripVertical, Save, Eye, ArrowLeft, User, Link as LinkIcon, Palette, Settings, ChevronDown, ChevronUp, Calendar, Lock, ShieldAlert, Clock, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"

interface BioLink {
    id?: string
    title: string
    url: string
    icon: string
    icon_type: string
    animation: string
    button_style: string
    is_active: boolean
    order_index: number
    start_date: string
    end_date: string
    sensitive_content: boolean
    password: string
    has_password?: boolean
    type: string
    isNew?: boolean
    isDeleted?: boolean
}

interface BioPage {
    id?: string
    username: string
    title: string
    description: string
    avatar_url: string
    theme: string
    theme_config: Record<string, string>
    social_links: Record<string, string>
    seo_title: string
    seo_description: string
    show_branding: boolean
    is_active: boolean
    sensitive_content: boolean
    is_verified: boolean
}

const themes = [
    // Classic Themes
    { id: 'default', name: 'Default', description: 'Clean and professional', category: 'Classic' },
    { id: 'dark', name: 'Dark', description: 'Sleek dark mode', category: 'Classic' },
    { id: 'minimal', name: 'Minimal', description: 'Simple and clean', category: 'Classic' },

    // Linktree-inspired Themes
    { id: 'artemis', name: 'Artemis', description: 'Warm beige & sage', category: 'Featured' },
    { id: 'balcombe', name: 'Balcombe', description: 'Teal ocean feel', category: 'Featured' },
    { id: 'boultont', name: 'Boultont', description: 'Earthy with salmon', category: 'Featured' },
    { id: 'bourke', name: 'Bourke', description: 'Athletic blue', category: 'Featured' },
    { id: 'constance', name: 'Constance', description: 'Clean neutral grey', category: 'Featured' },
    { id: 'coromandel', name: 'Coromandel', description: 'Warm bakery coral', category: 'Featured' },

    // Gradient Themes
    { id: 'gradient', name: 'Gradient', description: 'Vibrant purple to orange', category: 'Gradient' },
    { id: 'sunset', name: 'Sunset', description: 'Warm orange to purple', category: 'Gradient' },
    { id: 'ocean', name: 'Ocean', description: 'Cool blue gradient', category: 'Gradient' },

    // Premium Themes
    { id: 'neon', name: 'Neon', description: 'Cyberpunk neon city', category: 'Premium' },
    { id: 'glassmorphism', name: 'Glass', description: 'Modern glass effect', category: 'Premium' },
    { id: 'midnight', name: 'Midnight', description: 'Elegant dark blue', category: 'Premium' },
]

const buttonStyles = [
    { id: 'default', name: 'Default', description: 'Standard button' },
    { id: 'filled', name: 'Filled', description: 'Solid background' },
    { id: 'outline', name: 'Outline', description: 'Border only' },
    { id: 'rounded', name: 'Pill', description: 'Fully rounded' },
    { id: 'shadow', name: 'Shadow', description: 'Elevated with shadow' },
    { id: 'gradient', name: 'Gradient', description: 'Gradient background' },
]

const animations = [
    { id: 'none', name: 'None' },
    { id: 'pulse', name: 'Pulse' },
    { id: 'bounce', name: 'Bounce' },
    { id: 'shake', name: 'Shake' },
    { id: 'glow', name: 'Glow' },
    { id: 'slide', name: 'Slide In' },
    { id: 'wiggle', name: 'Wiggle' },
    { id: 'heartbeat', name: 'Heartbeat' },
]

// Organized emoji icons by category
const emojiCategories = [
    {
        name: 'Social',
        emojis: ['🔗', '🌐', '📸', '▶️', '🎵', '💼', '📧', '💬', '🐦', '📘']
    },
    {
        name: 'Business',
        emojis: ['🛒', '💰', '📊', '📈', '🏢', '💳', '🎯', '📋', '✅', '🔔']
    },
    {
        name: 'Creative',
        emojis: ['🎨', '📝', '🎬', '📷', '🎤', '🎧', '🎮', '🎪', '🎭', '🎹']
    },
    {
        name: 'Popular',
        emojis: ['⭐', '❤️', '🔥', '✨', '💎', '🌟', '💫', '🚀', '💪', '👑']
    },
    {
        name: 'Food & Drink',
        emojis: ['☕', '🍕', '🍔', '🍰', '🍷', '🥗', '🍣', '🌮', '🧁', '🍩']
    },
    {
        name: 'Nature',
        emojis: ['🌸', '🌺', '🌻', '🌙', '🌈', '☀️', '🌊', '🍀', '🌵', '🦋']
    },
    {
        name: 'Tech',
        emojis: ['📱', '💻', '🖥️', '⌨️', '🔌', '⚡', '🔧', '⚙️', '🤖', '👾']
    },
    {
        name: 'Lifestyle',
        emojis: ['🏠', '✈️', '🚗', '🚲', '💅', '💄', '👟', '👗', '🛍️', '📚']
    },
]

function CreateBioContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const editId = searchParams.get('edit')
    const [savedPageId, setSavedPageId] = useState<string | null>(null)

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [userId, setUserId] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState('profile')

    // Bio page state
    const [bioPage, setBioPage] = useState<BioPage>({
        username: '',
        title: '',
        description: '',
        avatar_url: '',
        theme: 'default',
        theme_config: {},
        social_links: {},
        seo_title: '',
        seo_description: '',
        show_branding: true,
        is_active: true,
        sensitive_content: false,
        is_verified: false,
    })

    // Links state
    const [links, setLinks] = useState<BioLink[]>([])
    const [linkDialogOpen, setLinkDialogOpen] = useState(false)
    const [editingLink, setEditingLink] = useState<BioLink | null>(null)
    const [newLink, setNewLink] = useState<BioLink>({
        title: '',
        url: '',
        icon: '🔗',
        icon_type: 'emoji',
        animation: 'none',
        button_style: 'default',
        is_active: true,
        order_index: 0,
        start_date: '',
        end_date: '',
        sensitive_content: false,
        password: '',
        type: 'link',
    })

    const [usernameCheck, setUsernameCheck] = useState<{
        username: string
        status: 'available' | 'taken' | 'unavailable'
    } | null>(null)
    const usernameStatus = usernameCheck?.username === bioPage.username ? usernameCheck.status : null
    const checkingUsername = Boolean(userId && !editId && isBioUsername(bioPage.username) && !usernameStatus)

    useEffect(() => {
        const checkUser = async () => {
            try {
                const { data: { user }, error } = await supabase.auth.getUser()
                if (error || !user) {
                    router.push('/login')
                    return
                }
                setUserId(user.id)

                if (editId) {
                    // Load existing bio page
                    const res = await authenticatedFetch(`/api/bio-pages?id=${editId}`)
                    if (res.ok) {
                        const { bioPage: existingPage } = await res.json()
                        if (existingPage) {
                            setBioPage({
                                id: existingPage.id,
                                username: existingPage.username || '',
                                title: existingPage.title || '',
                                description: existingPage.description || '',
                                avatar_url: existingPage.avatar_url || '',
                                theme: existingPage.theme || 'default',
                                theme_config: existingPage.theme_config || {},
                                social_links: existingPage.social_links || {},
                                seo_title: existingPage.seo_title || '',
                                seo_description: existingPage.seo_description || '',
                                show_branding: existingPage.show_branding !== false,
                                is_active: existingPage.is_active !== false,
                                sensitive_content: existingPage.sensitive_content || false,
                                is_verified: existingPage.is_verified || false,
                            })
                            setLinks((existingPage.bio_links || []).map((l: Record<string, unknown>) => ({
                                ...l,
                                start_date: l.start_date || '',
                                end_date: l.end_date || '',
                                sensitive_content: l.sensitive_content || false,
                                password: '',
                                has_password: !!l.has_password,
                                type: l.type || 'link',
                            })))
                        }
                    }
                }
                setLoading(false)
            } catch (err) {
                console.error('Auth check failed:', err)
                router.push('/login')
            }
        }
        checkUser()
    }, [router, editId])

    useEffect(() => {
        const username = bioPage.username
        if (!userId || editId || !isBioUsername(username)) return

        const controller = new AbortController()
        const timer = setTimeout(async () => {
            const params = new URLSearchParams({ username })
            if (savedPageId) params.set('page_id', savedPageId)
            try {
                const response = await authenticatedFetch(`/api/bio-pages/availability?${params}`, {
                    signal: controller.signal,
                })
                if (!response.ok) throw new Error('Username check failed')
                const { available } = await response.json()
                if (!controller.signal.aborted) {
                    setUsernameCheck({ username, status: available ? 'available' : 'taken' })
                }
            } catch {
                if (!controller.signal.aborted) {
                    setUsernameCheck({ username, status: 'unavailable' })
                }
            }
        }, 500)
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [bioPage.username, editId, savedPageId, userId])

    const handleSave = async () => {
        if (!userId) return

        // Validation
        if (!isBioUsername(bioPage.username)) {
            setError(bioUsernameError)
            return
        }
        if (!bioPage.title) {
            setError('Title is required')
            return
        }
        if (usernameStatus === 'taken') {
            setError('Username is already taken')
            return
        }

        setSaving(true)
        setError(null)

        try {
            // Save or update bio page
            // Filter empty social links before saving
            const cleanedSocialLinks = Object.fromEntries(
                Object.entries(bioPage.social_links || {}).filter(([, v]) => v && v.trim())
            )
            const pageId = editId || savedPageId
            const pageRes = await authenticatedFetch('/api/bio-pages', {
                method: pageId ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...bioPage,
                    social_links: cleanedSocialLinks,
                    id: pageId,
                }),
            })

            if (!pageRes.ok) {
                const data = await pageRes.json()
                throw new Error(data.error || 'Failed to save bio page')
            }

            const { bioPage: savedPage } = await pageRes.json()

            setSavedPageId(savedPage.id)
            for (const link of links) {
                if (link.isDeleted && !link.id) continue
                const response = link.isDeleted
                    ? await authenticatedFetch(`/api/bio-links?id=${link.id}`, { method: 'DELETE' })
                    : await authenticatedFetch('/api/bio-links', {
                        method: link.id ? 'PUT' : 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ ...link, bio_page_id: savedPage.id }),
                    })
                const result = await response.json()
                if (!response.ok) throw new Error(result.error || 'Failed to save a bio link')
                setLinks(current => link.isDeleted
                    ? current.filter(entry => entry !== link)
                    : current.map(entry => entry === link ? {
                        ...entry, id: result.link.id, isNew: false,
                        has_password: result.link.has_password, password: '',
                    } : entry))
            }

            router.push('/bio-links')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save')
        } finally {
            setSaving(false)
        }
    }

    const addLink = () => {
        setEditingLink(null)
        setNewLink({
            title: '',
            url: '',
            icon: '🔗',
            icon_type: 'emoji',
            animation: 'none',
            button_style: 'default',
            is_active: true,
            order_index: links.filter(l => !l.isDeleted).length,
            start_date: '',
            end_date: '',
            sensitive_content: false,
            password: '',
            type: 'link',
        })
        setLinkDialogOpen(true)
    }



    const editLink = (link: BioLink, index: number) => {
        setEditingLink({ ...link, order_index: index })
        setNewLink({ ...link })
        setLinkDialogOpen(true)
    }

    const saveLink = () => {
        // Headers only need a title, links need title + url
        if (newLink.type === 'header') {
            if (!newLink.title) return
        } else {
            if (!newLink.title || !newLink.url) return

            // Validate URL
            try {
                new URL(newLink.url)
            } catch {
                setError('Please enter a valid URL')
                return
            }
        }

        if (editingLink !== null) {
            // Update existing
            setLinks(links.map((l, i) =>
                i === editingLink.order_index ? { ...newLink, id: l.id } : l
            ))
        } else {
            // Add new
            setLinks([...links, { ...newLink, isNew: true }])
        }

        setLinkDialogOpen(false)
        setError(null)
    }

    const deleteLink = (index: number) => {
        const link = links[index]
        if (link.id) {
            // Mark for deletion
            setLinks(links.map((l, i) => i === index ? { ...l, isDeleted: true } : l))
        } else {
            // Remove from array
            setLinks(links.filter((_, i) => i !== index))
        }
    }

    const moveLink = (index: number, direction: 'up' | 'down') => {
        const newLinks = [...links]
        const newIndex = direction === 'up' ? index - 1 : index + 1
        if (newIndex < 0 || newIndex >= links.length) return

        [newLinks[index], newLinks[newIndex]] = [newLinks[newIndex], newLinks[index]]
        // Update order_index
        newLinks.forEach((link, i) => {
            link.order_index = i
        })
        setLinks(newLinks)
    }

    const toggleLinkActive = (index: number) => {
        setLinks(links.map((l, i) =>
            i === index ? { ...l, is_active: !l.is_active } : l
        ))
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    const activeLinks = links.filter(l => !l.isDeleted)

    return (
        <div className="min-h-screen bg-background">
            {/* Header */}
            <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
                <div className="container mx-auto px-4 h-14 sm:h-16 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" asChild>
                            <Link href="/bio-links">
                                <ArrowLeft className="h-5 w-5" />
                            </Link>
                        </Button>
                        <span className="font-semibold">
                            {editId ? 'Edit Bio Page' : 'Create Bio Page'}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        {editId && (
                            <Button variant="outline" size="sm" asChild>
                                <a href={`/b/${bioPage.username}`} target="_blank" rel="noopener noreferrer">
                                    <Eye className="mr-2 h-4 w-4" />
                                    Preview
                                </a>
                            </Button>
                        )}
                        <Button onClick={handleSave} disabled={saving}>
                            {saving ? (
                                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                            ) : (
                                <><Save className="mr-2 h-4 w-4" /> Save</>
                            )}
                        </Button>
                    </div>
                </div>
            </header>

            <main className="container mx-auto px-4 py-8">
                <div className="max-w-4xl mx-auto">
                    {/* Error Message */}
                    {error && (
                        <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                            {error}
                        </div>
                    )}

                    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                        <TabsList className="grid w-full grid-cols-4">
                            <TabsTrigger value="profile" className="flex items-center gap-2">
                                <User className="h-4 w-4" />
                                <span className="hidden sm:inline">Profile</span>
                            </TabsTrigger>
                            <TabsTrigger value="links" className="flex items-center gap-2">
                                <LinkIcon className="h-4 w-4" />
                                <span className="hidden sm:inline">Links</span>
                            </TabsTrigger>
                            <TabsTrigger value="theme" className="flex items-center gap-2">
                                <Palette className="h-4 w-4" />
                                <span className="hidden sm:inline">Theme</span>
                            </TabsTrigger>
                            <TabsTrigger value="settings" className="flex items-center gap-2">
                                <Settings className="h-4 w-4" />
                                <span className="hidden sm:inline">Settings</span>
                            </TabsTrigger>
                        </TabsList>

                        {/* Profile Tab */}
                        <TabsContent value="profile" className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Profile Information</CardTitle>
                                    <CardDescription>
                                        This is how you&apos;ll appear on your bio page
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    {/* Username */}
                                    <div className="space-y-2">
                                        <Label htmlFor="username">Username</Label>
                                        <div className="flex">
                                            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">
                                                seolnk.com/b/
                                            </span>
                                            <div className="relative flex-1">
                                                <Input
                                                    id="username"
                                                    value={bioPage.username}
                                                    onChange={(event) => {
                                                        const username = event.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '')
                                                        if (username === bioPage.username) return
                                                        setUsernameCheck(null)
                                                        setBioPage(previous => ({ ...previous, username }))
                                                    }}
                                                    className="rounded-l-none"
                                                    placeholder="username"
                                                    maxLength={30}
                                                    disabled={!!editId}
                                                />
                                                {checkingUsername && (
                                                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                                                )}
                                            </div>
                                        </div>
                                        <div role="status">
                                            {usernameStatus === 'available' && <p className="text-sm text-green-600">Username is available.</p>}
                                            {usernameStatus === 'taken' && <p className="text-sm text-destructive">Username is already taken.</p>}
                                            {usernameStatus === 'unavailable' && <p className="text-sm text-muted-foreground">Couldn’t check availability. You can still try saving.</p>}
                                        </div>
                                    </div>

                                    {/* Title */}
                                    <div className="space-y-2">
                                        <Label htmlFor="title">Display Name</Label>
                                        <Input
                                            id="title"
                                            value={bioPage.title}
                                            onChange={(e) => setBioPage({ ...bioPage, title: e.target.value })}
                                            placeholder="Your name or brand"
                                        />
                                    </div>

                                    {/* Description */}
                                    <div className="space-y-2">
                                        <Label htmlFor="description">Bio</Label>
                                        <Textarea
                                            id="description"
                                            value={bioPage.description}
                                            onChange={(e) => setBioPage({ ...bioPage, description: e.target.value })}
                                            placeholder="Tell people about yourself..."
                                            rows={3}
                                        />
                                    </div>

                                    {/* Avatar */}
                                    <div className="space-y-2">
                                        <Label htmlFor="avatar">Profile Picture URL</Label>
                                        <p className="text-xs text-muted-foreground">
                                            Supports images (JPG, PNG), animated GIFs, and video files (MP4, WebM)
                                        </p>
                                        <Input
                                            id="avatar"
                                            value={bioPage.avatar_url}
                                            onChange={(e) => setBioPage({ ...bioPage, avatar_url: e.target.value })}
                                            placeholder="https://example.com/avatar.jpg or .gif or .mp4"
                                        />
                                        {bioPage.avatar_url && (
                                            <div className="mt-2">
                                                <div className="w-20 h-20 rounded-full overflow-hidden border">
                                                    {/\.(mp4|webm|mov)$/i.test(bioPage.avatar_url) ? (
                                                        <video
                                                            src={bioPage.avatar_url}
                                                            autoPlay
                                                            loop
                                                            muted
                                                            playsInline
                                                            className="object-cover w-full h-full"
                                                        />
                                                    ) : (
                                                        <Image
                                                            src={bioPage.avatar_url}
                                                            alt="Preview"
                                                            width={80}
                                                            height={80}
                                                            className="object-cover w-full h-full"
                                                            unoptimized
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Links Tab */}
                        <TabsContent value="links" className="space-y-6">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle>Your Links</CardTitle>
                                        <CardDescription>
                                            Add and manage links on your bio page
                                        </CardDescription>
                                    </div>
                                    <Button onClick={addLink}>
                                        <Plus className="mr-2 h-4 w-4" />
                                        Add Link
                                    </Button>
                                </CardHeader>
                                <CardContent>
                                    {activeLinks.length === 0 ? (
                                        <div className="text-center py-12 text-muted-foreground">
                                            <LinkIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                            <p>No links added yet</p>
                                            <p className="text-sm">Click &quot;Add Link&quot; to get started</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {activeLinks.map((link, index) => (
                                                <div
                                                    key={link.id || index}
                                                    className={`flex items-center gap-3 p-3 rounded-lg border bg-card ${!link.is_active ? 'opacity-50' : ''}`}
                                                >
                                                    <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab" />
                                                    <span className="text-xl">{link.icon}</span>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-medium truncate">{link.title}</p>
                                                        <p className="text-sm text-muted-foreground truncate">{link.url}</p>
                                                        {/* Show badges for scheduling, sensitive, password */}
                                                        <div className="flex flex-wrap gap-1 mt-1">
                                                            {(link.start_date || link.end_date) && (
                                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-500/10 text-blue-600">
                                                                    <Clock className="w-2.5 h-2.5" /> Scheduled
                                                                </span>
                                                            )}
                                                            {link.sensitive_content && (
                                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/10 text-amber-600">
                                                                    <ShieldAlert className="w-2.5 h-2.5" /> Sensitive
                                                                </span>
                                                            )}
                                                            {(link.has_password || link.password) && (
                                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-500/10 text-purple-600">
                                                                    <Lock className="w-2.5 h-2.5" /> Protected
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => moveLink(index, 'up')}
                                                            disabled={index === 0}
                                                        >
                                                            <ChevronUp className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => moveLink(index, 'down')}
                                                            disabled={index === activeLinks.length - 1}
                                                        >
                                                            <ChevronDown className="h-4 w-4" />
                                                        </Button>
                                                        <Switch
                                                            checked={link.is_active}
                                                            onCheckedChange={() => toggleLinkActive(index)}
                                                        />
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => editLink(link, index)}
                                                        >
                                                            <Settings className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => deleteLink(index)}
                                                            className="text-destructive hover:text-destructive"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Theme Tab */}
                        <TabsContent value="theme" className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Choose a Theme</CardTitle>
                                    <CardDescription>
                                        Select a theme for your bio page
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        {themes.map((theme) => (
                                            <button
                                                key={theme.id}
                                                onClick={() => setBioPage({ ...bioPage, theme: theme.id })}
                                                className={`relative p-4 rounded-xl border-2 transition-all text-left ${bioPage.theme === theme.id
                                                    ? 'border-primary bg-primary/5'
                                                    : 'border-border hover:border-primary/50'
                                                    }`}
                                            >
                                                {/* Theme Preview */}
                                                <div className={`w-full aspect-[3/4] rounded-lg mb-3 ${getThemePreviewClass(theme.id)}`}>
                                                    <div className="p-2">
                                                        <div className="w-6 h-6 rounded-full bg-white/30 mx-auto mb-2" />
                                                        <div className="w-full h-2 rounded bg-white/20 mb-1" />
                                                        <div className="w-full h-2 rounded bg-white/20 mb-1" />
                                                        <div className="w-full h-2 rounded bg-white/20" />
                                                    </div>
                                                </div>
                                                <p className="font-medium text-sm">{theme.name}</p>
                                                <p className="text-xs text-muted-foreground">{theme.description}</p>
                                                {bioPage.theme === theme.id && (
                                                    <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                                                        <span className="text-white text-xs">✓</span>
                                                    </div>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Settings Tab */}
                        <TabsContent value="settings" className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>SEO Settings</CardTitle>
                                    <CardDescription>
                                        Optimize your page for search engines
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="seo_title">SEO Title</Label>
                                        <Input
                                            id="seo_title"
                                            value={bioPage.seo_title}
                                            onChange={(e) => setBioPage({ ...bioPage, seo_title: e.target.value })}
                                            placeholder={bioPage.title || 'Page title for search engines'}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="seo_description">SEO Description</Label>
                                        <Textarea
                                            id="seo_description"
                                            value={bioPage.seo_description}
                                            onChange={(e) => setBioPage({ ...bioPage, seo_description: e.target.value })}
                                            placeholder={bioPage.description || 'Description for search engines'}
                                            rows={2}
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Page Settings</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-medium">Page Active</p>
                                            <p className="text-sm text-muted-foreground">Make your page visible to visitors</p>
                                        </div>
                                        <Switch
                                            checked={bioPage.is_active}
                                            onCheckedChange={(checked) => setBioPage({ ...bioPage, is_active: checked })}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-medium">Show SEOLnk Branding</p>
                                            <p className="text-sm text-muted-foreground">&quot;Powered by SEOLnk&quot; footer</p>
                                        </div>
                                        <Switch
                                            checked={bioPage.show_branding}
                                            onCheckedChange={(checked) => setBioPage({ ...bioPage, show_branding: checked })}
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <CheckCircle2 className="h-5 w-5 text-blue-500" />
                                        Verification Badge
                                    </CardTitle>
                                    <CardDescription>
                                        Show a verified checkmark next to your name
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-medium">Display Verified Badge</p>
                                            <p className="text-sm text-muted-foreground">
                                                A blue checkmark will appear next to your display name
                                            </p>
                                        </div>
                                        <Switch
                                            checked={bioPage.is_verified}
                                            onCheckedChange={(checked) => setBioPage({ ...bioPage, is_verified: checked })}
                                        />
                                    </div>
                                    {bioPage.is_verified && (
                                        <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-800 p-4">
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold">{bioPage.title || 'Your Name'}</span>
                                                <CheckCircle2 className="h-4 w-4 text-blue-500 fill-blue-500" />
                                            </div>
                                            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Preview of how the badge will look</p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>


                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <ShieldAlert className="h-5 w-5 text-amber-500" />
                                        Sensitive Content
                                    </CardTitle>
                                    <CardDescription>
                                        Add an age verification / content warning gate
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-medium">Enable Content Warning</p>
                                            <p className="text-sm text-muted-foreground">
                                                Visitors will see a warning popup before viewing your page.
                                                They must confirm they are 18+ or consent to viewing sensitive content.
                                            </p>
                                        </div>
                                        <Switch
                                            checked={bioPage.sensitive_content}
                                            onCheckedChange={(checked) => setBioPage({ ...bioPage, sensitive_content: checked })}
                                        />
                                    </div>
                                    {bioPage.sensitive_content && (
                                        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-4">
                                            <div className="flex gap-3">
                                                <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                                                <div className="text-sm text-amber-800 dark:text-amber-200">
                                                    <p className="font-medium mb-1">Content Warning Active</p>
                                                    <p>Visitors will see an age verification dialog before accessing your bio page. They must click &quot;I am 18+ / I understand&quot; to proceed.</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Social Media Links */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Social Media Links</CardTitle>
                                    <CardDescription>
                                        Add your social profiles — icons appear at the bottom of your bio page
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {[
                                        { key: 'instagram', label: 'Instagram', icon: '📸', placeholder: 'https://instagram.com/username' },
                                        { key: 'tiktok', label: 'TikTok', icon: '🎵', placeholder: 'https://tiktok.com/@username' },
                                        { key: 'youtube', label: 'YouTube', icon: '▶️', placeholder: 'https://youtube.com/@channel' },
                                        { key: 'x', label: 'X (Twitter)', icon: '𝕏', placeholder: 'https://x.com/username' },
                                        { key: 'facebook', label: 'Facebook', icon: '📘', placeholder: 'https://facebook.com/username' },
                                        { key: 'linkedin', label: 'LinkedIn', icon: '💼', placeholder: 'https://linkedin.com/in/username' },
                                        { key: 'github', label: 'GitHub', icon: '💻', placeholder: 'https://github.com/username' },
                                        { key: 'spotify', label: 'Spotify', icon: '🎧', placeholder: 'https://open.spotify.com/user/...' },
                                        { key: 'discord', label: 'Discord', icon: '🎮', placeholder: 'https://discord.gg/invite-code' },
                                        { key: 'twitch', label: 'Twitch', icon: '📺', placeholder: 'https://twitch.tv/username' },
                                        { key: 'whatsapp', label: 'WhatsApp', icon: '💬', placeholder: 'https://wa.me/phone-number' },
                                        { key: 'telegram', label: 'Telegram', icon: '✈️', placeholder: 'https://t.me/username' },
                                        { key: 'pinterest', label: 'Pinterest', icon: '📌', placeholder: 'https://pinterest.com/username' },
                                        { key: 'snapchat', label: 'Snapchat', icon: '👻', placeholder: 'https://snapchat.com/add/username' },
                                        { key: 'website', label: 'Website', icon: '🌐', placeholder: 'https://yourwebsite.com' },
                                        { key: 'email', label: 'Email', icon: '📧', placeholder: 'mailto:you@example.com' },
                                    ].map(({ key, label, icon, placeholder }) => (
                                        <div key={key} className="flex items-center gap-3">
                                            <span className="text-xl w-8 text-center shrink-0">{icon}</span>
                                            <div className="flex-1">
                                                <Input
                                                    placeholder={placeholder}
                                                    value={(bioPage.social_links as Record<string, string>)?.[key] || ''}
                                                    onChange={(e) => setBioPage({
                                                        ...bioPage,
                                                        social_links: {
                                                            ...bioPage.social_links,
                                                            [key]: e.target.value
                                                        }
                                                    })}
                                                />
                                            </div>
                                            <span className="text-xs text-muted-foreground hidden sm:block w-20 shrink-0">{label}</span>
                                        </div>
                                    ))}
                                    <p className="text-xs text-muted-foreground mt-2">Leave fields empty to hide them. Only filled platforms will show icons.</p>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
            </main>

            {/* Add/Edit Link Dialog */}
            <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
                <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
                    <DialogHeader className="p-6 pb-0">
                        <DialogTitle>{editingLink ? 'Edit Link' : 'Add New Link'}</DialogTitle>
                        <DialogDescription>
                            Add a link to your Linktree page
                        </DialogDescription>
                    </DialogHeader>
                    <div className="overflow-y-auto max-h-[calc(90vh-10rem)] px-6">
                    <div className="space-y-5 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="link_title">Title</Label>
                            <Input
                                id="link_title"
                                value={newLink.title}
                                onChange={(e) => setNewLink({ ...newLink, title: e.target.value })}
                                placeholder="My Website"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="link_url">URL</Label>
                            <Input
                                id="link_url"
                                value={newLink.url}
                                onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
                                placeholder="https://example.com"
                            />
                        </div>

                        {/* Emoji Picker by Category */}
                        <div className="space-y-3">
                            <Label>Icon</Label>
                            <div className="space-y-3 max-h-48 overflow-y-auto pr-2 border rounded-lg p-3 bg-muted/30">
                                {emojiCategories.map((category) => (
                                    <div key={category.name}>
                                        <p className="text-xs font-medium text-muted-foreground mb-2">{category.name}</p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {category.emojis.map((emoji) => (
                                                <button
                                                    key={emoji}
                                                    type="button"
                                                    onClick={() => setNewLink({ ...newLink, icon: emoji })}
                                                    className={`w-9 h-9 rounded-lg border flex items-center justify-center text-lg transition-all ${newLink.icon === emoji
                                                        ? 'border-primary bg-primary/10 scale-110'
                                                        : 'border-border hover:border-primary/50 hover:bg-muted'
                                                        }`}
                                                >
                                                    {emoji}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Button Style */}
                        <div className="space-y-2">
                            <Label>Button Style</Label>
                            <Select
                                value={newLink.button_style}
                                onValueChange={(value) => setNewLink({ ...newLink, button_style: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {buttonStyles.map((style) => (
                                        <SelectItem key={style.id} value={style.id}>
                                            <span className="font-medium">{style.name}</span>
                                            <span className="text-muted-foreground ml-2 text-xs">- {style.description}</span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Animation */}
                        <div className="space-y-2">
                            <Label>Animation</Label>
                            <Select
                                value={newLink.animation}
                                onValueChange={(value) => setNewLink({ ...newLink, animation: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {animations.map((anim) => (
                                        <SelectItem key={anim.id} value={anim.id}>
                                            {anim.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Divider */}
                        <div className="border-t pt-4 space-y-4">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Link Management</p>

                            {/* Schedule */}
                            <div className="space-y-3">
                                <Label className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-blue-500" />
                                    Schedule Link
                                </Label>
                                <p className="text-xs text-muted-foreground -mt-1">
                                    Set start/end dates to automatically show this link during a promo or launch
                                </p>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="start_date" className="text-xs">Start Date</Label>
                                        <Input
                                            id="start_date"
                                            type="datetime-local"
                                            value={newLink.start_date}
                                            onChange={(e) => setNewLink({ ...newLink, start_date: e.target.value })}
                                            className="text-sm"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="end_date" className="text-xs">End Date</Label>
                                        <Input
                                            id="end_date"
                                            type="datetime-local"
                                            value={newLink.end_date}
                                            onChange={(e) => setNewLink({ ...newLink, end_date: e.target.value })}
                                            className="text-sm"
                                        />
                                    </div>
                                </div>
                                {(newLink.start_date || newLink.end_date) && (
                                    <button
                                        type="button"
                                        onClick={() => setNewLink({ ...newLink, start_date: '', end_date: '' })}
                                        className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                                    >
                                        Clear schedule
                                    </button>
                                )}
                            </div>

                            {/* Sensitive Content per-link */}
                            <div className="flex items-center justify-between py-2">
                                <div className="flex items-center gap-2">
                                    <ShieldAlert className="h-4 w-4 text-amber-500" />
                                    <div>
                                        <p className="text-sm font-medium">Sensitive Content</p>
                                        <p className="text-xs text-muted-foreground">Show a warning before opening this link</p>
                                    </div>
                                </div>
                                <Switch
                                    checked={newLink.sensitive_content}
                                    onCheckedChange={(checked) => setNewLink({ ...newLink, sensitive_content: checked })}
                                />
                            </div>

                            {/* Password Protection */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Lock className="h-4 w-4 text-purple-500" />
                                        <div>
                                            <p className="text-sm font-medium">Password Protection</p>
                                            <p className="text-xs text-muted-foreground">Require a password to access this link</p>
                                        </div>
                                    </div>
                                    <Switch
                                        checked={newLink.password.length > 0 || !!newLink.has_password}
                                        onCheckedChange={(checked) => {
                                            if (!checked) {
                                                setNewLink({ ...newLink, password: '', has_password: false })
                                            } else {
                                                // Just toggle on, user will type password
                                                setNewLink({ ...newLink, has_password: true })
                                            }
                                        }}
                                    />
                                </div>
                                {(newLink.password.length > 0 || newLink.has_password) && (
                                    <div className="pl-6 space-y-2">
                                        <Input
                                            type="password"
                                            value={newLink.password}
                                            onChange={(e) => setNewLink({ ...newLink, password: e.target.value })}
                                            placeholder={newLink.has_password && !newLink.password ? '••••••• (leave blank to keep current)' : 'Enter password'}
                                            className="text-sm"
                                        />
                                        {newLink.has_password && !newLink.password && (
                                            <p className="text-xs text-green-600">🔒 This link is currently password protected</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                    </div>
                    <DialogFooter className="p-6 pt-4 border-t">
                        <Button variant="outline" onClick={() => setLinkDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={saveLink} disabled={!newLink.title || !newLink.url}>
                            {editingLink ? 'Update' : 'Add'} Link
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

function getThemePreviewClass(themeId: string): string {
    const classes: Record<string, string> = {
        // Classic
        default: 'bg-gradient-to-br from-slate-100 to-slate-200',
        dark: 'bg-gradient-to-br from-zinc-800 to-black',
        minimal: 'bg-white border border-black',

        // Featured (Linktree-inspired)
        artemis: 'bg-gradient-to-b from-[#c5b9a8] to-[#a89b88]',
        balcombe: 'bg-gradient-to-b from-[#2a9d8f] to-[#1a7a70]',
        boultont: 'bg-gradient-to-b from-[#5c4a3a] to-[#3d3025]',
        bourke: 'bg-gradient-to-b from-[#2563eb] to-[#1e40af]',
        constance: 'bg-gradient-to-b from-[#e8e4df] to-[#cec6bd]',
        coromandel: 'bg-gradient-to-b from-[#f5ebe0] to-[#e3d5c3]',

        // Gradient
        gradient: 'bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400',
        sunset: 'bg-gradient-to-br from-orange-400 via-rose-500 to-purple-600',
        ocean: 'bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-700',

        // Premium
        neon: 'bg-gradient-to-b from-[#1a0533] to-[#150525]',
        glassmorphism: 'bg-gradient-to-br from-slate-700 via-purple-800 to-slate-700',
        midnight: 'bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900',
    }
    return classes[themeId] || classes.default
}

export default function CreateBioPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
            <CreateBioContent />
        </Suspense>
    )
}
