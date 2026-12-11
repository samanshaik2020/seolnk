'use client'

import Link from 'next/link'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Loader2, ExternalLink, Link as LinkIcon, Share2, User, ShieldAlert, Lock, Clock, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getBioLinkDestination } from '@/lib/bio-link-destination'

interface BioLink {
    id: string
    title: string
    url: string | null
    icon: string | null
    icon_type: string
    thumbnail_url: string | null
    animation: string
    button_style: string
    is_active: boolean
    order_index: number
    clicks: number
    start_date: string | null
    end_date: string | null
    sensitive_content: boolean
    has_password: boolean
    type: string
}

interface BioPage {
    id: string
    username: string
    title: string
    description: string | null
    avatar_url: string | null
    theme: string
    theme_config: Record<string, string>
    social_links: Record<string, string>
    show_branding: boolean
    sensitive_content: boolean
    is_verified: boolean
    bio_links: BioLink[]
}

interface ThemeStyles {
    background: string
    cardBg: string
    textPrimary: string
    textSecondary: string
    buttonBg: string
    buttonText: string
    buttonBorder: string
    buttonHover: string
    accent: string
}

const themes: Record<string, ThemeStyles> = {
    default: {
        background: 'bg-gradient-to-br from-slate-50 to-slate-100',
        cardBg: 'bg-white/80',
        textPrimary: 'text-slate-900',
        textSecondary: 'text-slate-600',
        buttonBg: 'bg-white',
        buttonText: 'text-slate-900',
        buttonBorder: 'border-slate-200',
        buttonHover: 'hover:bg-slate-50 hover:scale-[1.02]',
        accent: 'bg-blue-500'
    },
    dark: {
        background: 'bg-gradient-to-br from-zinc-900 via-black to-zinc-900',
        cardBg: 'bg-zinc-900/50',
        textPrimary: 'text-white',
        textSecondary: 'text-zinc-400',
        buttonBg: 'bg-zinc-800',
        buttonText: 'text-white',
        buttonBorder: 'border-zinc-700',
        buttonHover: 'hover:bg-zinc-700 hover:scale-[1.02]',
        accent: 'bg-white'
    },
    minimal: {
        background: 'bg-white',
        cardBg: 'bg-transparent',
        textPrimary: 'text-black',
        textSecondary: 'text-gray-500',
        buttonBg: 'bg-transparent',
        buttonText: 'text-black',
        buttonBorder: 'border-black',
        buttonHover: 'hover:bg-black hover:text-white hover:scale-[1.02]',
        accent: 'bg-black'
    },
    // Linktree-inspired themes
    artemis: {
        background: 'bg-gradient-to-b from-[#c5b9a8] via-[#b8ac9a] to-[#a89b88]',
        cardBg: 'bg-[#d4c9b8]/30 backdrop-blur-sm',
        textPrimary: 'text-[#3d3529]',
        textSecondary: 'text-[#5a4f3f]',
        buttonBg: 'bg-[#d6cdc0]/70 backdrop-blur-sm',
        buttonText: 'text-[#3d3529]',
        buttonBorder: 'border-[#c5b9a8]/50',
        buttonHover: 'hover:bg-[#e0d7ca]/80 hover:scale-[1.02]',
        accent: 'bg-[#8a7d6b]'
    },
    balcombe: {
        background: 'bg-gradient-to-b from-[#2a9d8f] via-[#238b80] to-[#1a7a70]',
        cardBg: 'bg-white/15 backdrop-blur-md',
        textPrimary: 'text-white',
        textSecondary: 'text-white/80',
        buttonBg: 'bg-white/90 backdrop-blur-sm',
        buttonText: 'text-[#1a3a35]',
        buttonBorder: 'border-white/30',
        buttonHover: 'hover:bg-white hover:scale-[1.02] hover:shadow-lg',
        accent: 'bg-white'
    },
    boultont: {
        background: 'bg-gradient-to-b from-[#5c4a3a] via-[#4a3b2e] to-[#3d3025]',
        cardBg: 'bg-[#3d3025]/40',
        textPrimary: 'text-[#f5e6d3]',
        textSecondary: 'text-[#d4b896]',
        buttonBg: 'bg-[#e8a87c]',
        buttonText: 'text-[#3d3025]',
        buttonBorder: 'border-[#d4956a]/50',
        buttonHover: 'hover:bg-[#f0b88a] hover:scale-[1.02]',
        accent: 'bg-[#e8a87c]'
    },
    bourke: {
        background: 'bg-gradient-to-b from-[#2563eb] via-[#1d4ed8] to-[#1e40af]',
        cardBg: 'bg-white/10 backdrop-blur-md',
        textPrimary: 'text-white',
        textSecondary: 'text-blue-100/80',
        buttonBg: 'bg-white/95',
        buttonText: 'text-[#1e3a5f]',
        buttonBorder: 'border-white/30',
        buttonHover: 'hover:bg-white hover:scale-[1.02] hover:shadow-lg',
        accent: 'bg-white'
    },
    constance: {
        background: 'bg-gradient-to-b from-[#e8e4df] via-[#d9d3cc] to-[#cec6bd]',
        cardBg: 'bg-white/40 backdrop-blur-sm',
        textPrimary: 'text-[#2d2926]',
        textSecondary: 'text-[#5a5550]',
        buttonBg: 'bg-white/80 backdrop-blur-sm',
        buttonText: 'text-[#2d2926]',
        buttonBorder: 'border-[#c5bfb8]/50',
        buttonHover: 'hover:bg-white hover:scale-[1.02] hover:shadow-md',
        accent: 'bg-[#6b6560]'
    },
    coromandel: {
        background: 'bg-gradient-to-b from-[#f5ebe0] via-[#ede3d6] to-[#e3d5c3]',
        cardBg: 'bg-white/40',
        textPrimary: 'text-[#8b4513]',
        textSecondary: 'text-[#a0785c]',
        buttonBg: 'bg-[#e8a87c]/80',
        buttonText: 'text-[#5c2e0e]',
        buttonBorder: 'border-[#d4956a]/30',
        buttonHover: 'hover:bg-[#e8a87c] hover:scale-[1.02]',
        accent: 'bg-[#c17840]'
    },
    neon: {
        background: 'bg-gradient-to-b from-[#1a0533] via-[#0d0221] to-[#150525]',
        cardBg: 'bg-purple-950/30 backdrop-blur-md',
        textPrimary: 'text-white',
        textSecondary: 'text-purple-200/70',
        buttonBg: 'bg-[#e8a87c]',
        buttonText: 'text-[#1a0533]',
        buttonBorder: 'border-[#d4956a]/30',
        buttonHover: 'hover:bg-[#f0b88a] hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(232,168,124,0.3)]',
        accent: 'bg-[#e8a87c]'
    },
    gradient: {
        background: 'bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400',
        cardBg: 'bg-white/10 backdrop-blur-lg',
        textPrimary: 'text-white',
        textSecondary: 'text-white/80',
        buttonBg: 'bg-white/20 backdrop-blur-sm',
        buttonText: 'text-white',
        buttonBorder: 'border-white/30',
        buttonHover: 'hover:bg-white/30 hover:scale-[1.02]',
        accent: 'bg-white'
    },
    sunset: {
        background: 'bg-gradient-to-br from-orange-400 via-rose-500 to-purple-600',
        cardBg: 'bg-white/10 backdrop-blur-lg',
        textPrimary: 'text-white',
        textSecondary: 'text-white/80',
        buttonBg: 'bg-white/20 backdrop-blur-sm',
        buttonText: 'text-white',
        buttonBorder: 'border-white/30',
        buttonHover: 'hover:bg-white/30 hover:scale-[1.02]',
        accent: 'bg-white'
    },
    ocean: {
        background: 'bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-700',
        cardBg: 'bg-white/10 backdrop-blur-lg',
        textPrimary: 'text-white',
        textSecondary: 'text-white/80',
        buttonBg: 'bg-white/20 backdrop-blur-sm',
        buttonText: 'text-white',
        buttonBorder: 'border-white/30',
        buttonHover: 'hover:bg-white/30 hover:scale-[1.02]',
        accent: 'bg-white'
    },
    glassmorphism: {
        background: 'bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900',
        cardBg: 'bg-white/5 backdrop-blur-xl border border-white/10',
        textPrimary: 'text-white',
        textSecondary: 'text-white/70',
        buttonBg: 'bg-white/10 backdrop-blur-md',
        buttonText: 'text-white',
        buttonBorder: 'border-white/20',
        buttonHover: 'hover:bg-white/20 hover:scale-[1.02] hover:border-white/40',
        accent: 'bg-gradient-to-r from-blue-400 to-purple-400'
    },
    midnight: {
        background: 'bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900',
        cardBg: 'bg-blue-950/50 backdrop-blur-lg',
        textPrimary: 'text-white',
        textSecondary: 'text-blue-200/80',
        buttonBg: 'bg-blue-800/50 backdrop-blur-sm',
        buttonText: 'text-white',
        buttonBorder: 'border-blue-400/30',
        buttonHover: 'hover:bg-blue-700/50 hover:scale-[1.02]',
        accent: 'bg-blue-400'
    },
}

const animations: Record<string, string> = {
    none: '',
    pulse: 'animate-pulse',
    bounce: 'hover:animate-bounce',
    shake: 'hover:animate-[shake_0.5s_ease-in-out]',
    glow: 'hover:shadow-[0_0_25px_rgba(255,255,255,0.4)] transition-shadow duration-300',
    slide: 'hover:-translate-y-1 transition-transform duration-200',
    wiggle: 'hover:animate-[wiggle_0.3s_ease-in-out]',
    heartbeat: 'hover:animate-[heartbeat_0.5s_ease-in-out]',
}

function isLinkScheduleActive(link: BioLink): boolean {
    const now = new Date()
    if (link.start_date) {
        const start = new Date(link.start_date)
        if (now < start) return false
    }
    if (link.end_date) {
        const end = new Date(link.end_date)
        if (now > end) return false
    }
    return true
}

function getScheduleLabel(link: BioLink): string | null {
    if (!link.start_date && !link.end_date) return null
    const now = new Date()
    if (link.start_date && new Date(link.start_date) > now) {
        return `Available ${new Date(link.start_date).toLocaleDateString()}`
    }
    if (link.end_date) {
        const end = new Date(link.end_date)
        if (end > now) return `Ends ${end.toLocaleDateString()}`
    }
    return null
}

// -------------------------------------------------------
// SVG Social Media Icons (matches Linktree icon style)
// -------------------------------------------------------
function SocialIconTikTok({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.34-6.34V8.75a8.16 8.16 0 004.76 1.52V6.84a4.85 4.85 0 01-1-.15z"/>
        </svg>
    )
}

function SocialIconYouTube({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
    )
}

function SocialIconX({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
    )
}

function SocialIconInstagram({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
        </svg>
    )
}

function SocialIconFacebook({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
    )
}

function SocialIconLinkedIn({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
        </svg>
    )
}

function SocialIconGitHub({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
        </svg>
    )
}

function SocialIconSpotify({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
        </svg>
    )
}

function SocialIconWhatsApp({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
    )
}

// Map platform names to SVG icon components
const socialIconMap: Record<string, React.FC<{ className?: string }>> = {
    tiktok: SocialIconTikTok,
    youtube: SocialIconYouTube,
    x: SocialIconX,
    twitter: SocialIconX,
    instagram: SocialIconInstagram,
    facebook: SocialIconFacebook,
    linkedin: SocialIconLinkedIn,
    github: SocialIconGitHub,
    spotify: SocialIconSpotify,
    whatsapp: SocialIconWhatsApp,
}

function getSocialEmoji(platform: string): string {
    const icons: Record<string, string> = {
        telegram: '✈️', email: '📧', website: '🌐',
        discord: '🎮', twitch: '📺', pinterest: '📌', snapchat: '👻'
    }
    return icons[platform.toLowerCase()] || '🔗'
}

export default function BioPageClient({ username }: { username: string }) {
    const [bioPage, setBioPage] = useState<BioPage | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<'not-found' | 'unavailable' | null>(null)
    const [copied, setCopied] = useState(false)
    const [userAgent, setUserAgent] = useState('')
    const [webFallbackLinkId, setWebFallbackLinkId] = useState<string | null>(null)

    const [sensitiveGatePassed, setSensitiveGatePassed] = useState(false)
    const [sensitiveConfirmLink, setSensitiveConfirmLink] = useState<BioLink | null>(null)
    const [passwordPromptLink, setPasswordPromptLink] = useState<BioLink | null>(null)
    const [passwordInput, setPasswordInput] = useState('')
    const [passwordError, setPasswordError] = useState<string | null>(null)
    const [passwordVerifying, setPasswordVerifying] = useState(false)
    const [unlockedLinks, setUnlockedLinks] = useState<Record<string, string>>({})

    useEffect(() => {
        const controller = new AbortController()
        const fetchBioPage = async () => {
            try {
                const res = await fetch(`/api/bio-pages?username=${encodeURIComponent(username)}`, {
                    signal: controller.signal,
                })
                if (!res.ok) {
                    if (!controller.signal.aborted) setError(res.status === 404 ? 'not-found' : 'unavailable')
                    return
                }
                const { bioPage } = await res.json()
                if (controller.signal.aborted) return
                setError(null)
                setUserAgent(navigator.userAgent)
                setBioPage(bioPage)

                fetch('/api/bio-analytics', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: 'page_view',
                        bio_page_id: bioPage.id,
                        referrer: document.referrer,
                        user_agent: navigator.userAgent
                    })
                }).catch(console.error)
            } catch {
                if (!controller.signal.aborted) setError('unavailable')
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }
        fetchBioPage()
        return () => controller.abort()
    }, [username])

    const destinationFor = (link: BioLink) => getBioLinkDestination(
        link.has_password ? unlockedLinks[link.id] : link.url, userAgent
    )
    const sensitiveDestination = sensitiveConfirmLink && destinationFor(sensitiveConfirmLink)
    const unlockedDestination = passwordPromptLink && destinationFor(passwordPromptLink)

    const openPasswordPrompt = (link: BioLink) => {
        setPasswordPromptLink(link)
        setPasswordInput('')
        setPasswordError(null)
    }

    const trackLinkClick = (link: BioLink, showWebFallback: boolean) => {
        setWebFallbackLinkId(showWebFallback ? link.id : null)
        void fetch('/api/bio-analytics', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            keepalive: true,
            body: JSON.stringify({
                type: 'link_click',
                link_id: link.id,
                bio_page_id: bioPage?.id,
                referrer: document.referrer,
                user_agent: userAgent,
            }),
        }).catch(error => console.error('Failed to track click:', error))
    }

    const handlePasswordSubmit = async () => {
        if (!passwordPromptLink || !passwordInput || passwordVerifying) return
        setPasswordVerifying(true); setPasswordError(null)
        try {
            const res = await fetch('/api/bio-links/verify-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ link_id: passwordPromptLink.id, password: passwordInput })
            })
            if (res.ok) {
                const { url } = await res.json()
                if (!getBioLinkDestination(url, userAgent)) {
                    setPasswordError('This destination is unavailable.')
                    return
                }
                setUnlockedLinks(prev => ({ ...prev, [passwordPromptLink.id]: url }))
                setPasswordInput('')
            } else { setPasswordError('Incorrect password. Please try again.') }
        } catch { setPasswordError('Failed to verify password. Please try again.') }
        finally { setPasswordVerifying(false) }
    }

    const handleShare = async () => {
        const url = window.location.href
        if (navigator.share) {
            try { await navigator.share({ title: bioPage?.title, url }) } catch { /* cancelled */ }
        } else {
            await navigator.clipboard.writeText(url)
            setCopied(true); setTimeout(() => setCopied(false), 2000)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    if (error || !bioPage) {
        const unavailable = error === 'unavailable'
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
                <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center mx-auto mb-4">
                        <User className="w-8 h-8 text-slate-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800 mb-2">{unavailable ? 'Page unavailable' : 'Page not found'}</h1>
                    <p className="text-slate-600 mb-6">
                        {unavailable ? 'This bio page couldn’t load. Try again in a moment.' : `The bio page @${username} doesn’t exist or has been removed.`}
                    </p>
                    <Button asChild><Link href="/">Create Your Own Bio Page</Link></Button>
                </div>
            </div>
        )
    }

    const theme = themes[bioPage.theme] || themes.default
    const visibleLinks = bioPage.bio_links?.filter(link => link.is_active && isLinkScheduleActive(link)) || []

    // Sensitive content gate
    if (bioPage.sensitive_content && !sensitiveGatePassed) {
        return (
            <div className={`min-h-screen ${theme.background} flex items-center justify-center p-4`}>
                <div className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl overflow-hidden">
                    <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-6 text-center">
                        <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-4">
                            <ShieldAlert className="w-8 h-8 text-white" />
                        </div>
                        <h2 className="text-xl font-bold text-white">Content Warning</h2>
                    </div>
                    <div className="p-6 space-y-4">
                        <p className="text-center text-slate-700 dark:text-slate-300 leading-relaxed">
                            The page <span className="font-semibold">@{bioPage.username}</span> has been marked as containing <span className="font-semibold">sensitive content</span>.
                        </p>
                        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
                            By continuing, you confirm that you are at least <span className="font-semibold">18 years of age</span>.
                        </p>
                        <div className="flex flex-col gap-3 pt-2">
                            <button onClick={() => setSensitiveGatePassed(true)} className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold rounded-xl hover:from-amber-600 hover:to-orange-600 transition-all shadow-lg hover:shadow-xl active:scale-[0.98]">
                                I am 18+ — Continue
                            </button>
                            <Link href="/" className="w-full py-3 px-4 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-slate-300 font-medium rounded-xl text-center hover:bg-slate-200 dark:hover:bg-zinc-700 transition-all">Go Back</Link>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className={`min-h-screen ${theme.background} py-8 px-4`}>
            <div className="max-w-lg mx-auto">
                {/* Share Button */}
                <div className="flex justify-end mb-4">
                    <Button variant="ghost" size="icon" onClick={handleShare} className={`${theme.textSecondary} hover:bg-white/10 rounded-full`}>
                        <Share2 className="h-5 w-5" />
                    </Button>
                    {copied && (
                        <span className={`absolute top-2 right-16 ${theme.textPrimary} text-sm bg-white/20 px-3 py-1 rounded-full backdrop-blur-sm`}>Link copied!</span>
                    )}
                </div>

                {/* Profile Section */}
                <div className="text-center mb-8">
                    <div className="relative inline-block mb-4">
                        {bioPage.avatar_url ? (
                            <div className="relative w-24 h-24 rounded-full overflow-hidden ring-4 ring-white/20 shadow-xl">
                                {/\.(mp4|webm|mov)$/i.test(bioPage.avatar_url) ? (
                                    <video src={bioPage.avatar_url} autoPlay loop muted playsInline className="w-full h-full object-cover" />
                                ) : (
                                    <Image src={bioPage.avatar_url} alt={bioPage.title} fill className="object-cover" unoptimized />
                                )}
                            </div>
                        ) : (
                            <div className={`w-24 h-24 rounded-full ${theme.buttonBg} flex items-center justify-center ring-4 ring-white/20 shadow-xl`}>
                                <User className={`w-12 h-12 ${theme.textSecondary}`} />
                            </div>
                        )}
                    </div>

                    {/* Name & Verification Badge */}
                    <div className="flex items-center justify-center gap-1.5 mb-2">
                        <h1 className={`text-2xl font-bold ${theme.textPrimary}`}>{bioPage.title}</h1>
                        {bioPage.is_verified && (
                            <CheckCircle2 className="w-6 h-6 text-blue-500 fill-blue-500 shrink-0" />
                        )}
                    </div>
                    {bioPage.description && (
                        <p className={`${theme.textSecondary} max-w-sm mx-auto leading-relaxed`}>{bioPage.description}</p>
                    )}
                </div>

                {/* Links */}
                <div className="space-y-3">
                    {visibleLinks.map((link) => {
                        if (link.type === 'header') {
                            return <h2 key={link.id} className={`pt-2 font-semibold ${theme.textPrimary}`}>{link.title}</h2>
                        }

                        const scheduleLabel = getScheduleLabel(link)
                        const isProtected = link.has_password && !unlockedLinks[link.id]
                        const needsConfirmation = link.sensitive_content && !sensitiveGatePassed
                        const destination = destinationFor(link)
                        const direct = isProtected || needsConfirmation ? null : destination
                        const Tag = direct ? 'a' : 'button'

                        return (
                            <div key={link.id}>
                                <Tag
                                    {...(direct
                                        ? { href: direct.href, target: direct.target, rel: 'noopener noreferrer' }
                                        : { type: 'button' as const, disabled: !destination && !isProtected })}
                                    onClick={() => {
                                        if (direct) trackLinkClick(link, direct.canOfferWebFallback)
                                        else if (needsConfirmation) setSensitiveConfirmLink(link)
                                        else if (isProtected) openPasswordPrompt(link)
                                    }}
                                    className={`
                                        w-full p-4 rounded-xl border transition-all duration-200
                                        ${theme.buttonBg} ${theme.buttonBorder} ${theme.buttonText} ${theme.buttonHover}
                                        ${animations[link.animation] || ''}
                                        flex items-center justify-between gap-3 group
                                        shadow-sm hover:shadow-md relative
                                    `}
                                >
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        {link.icon && <span className="text-xl shrink-0">{link.icon}</span>}
                                        {link.thumbnail_url && (
                                            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                                                <Image src={link.thumbnail_url} alt="" width={40} height={40} className="object-cover" unoptimized />
                                            </div>
                                        )}
                                        <div className="flex flex-col items-start min-w-0">
                                            <span className="font-medium truncate">{link.title}</span>
                                            {scheduleLabel && (
                                                <span className="inline-flex items-center gap-1 text-[10px] opacity-70 mt-0.5">
                                                    <Clock className="w-2.5 h-2.5" /> {scheduleLabel}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        {link.sensitive_content && <ShieldAlert className="w-3.5 h-3.5 opacity-50" />}
                                        {isProtected && <Lock className="w-3.5 h-3.5 opacity-50" />}
                                        <ExternalLink className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                </Tag>
                                {webFallbackLinkId === link.id && direct?.canOfferWebFallback && (
                                    <a href={direct.webUrl} className={`mt-1 inline-block px-2 py-1 text-sm underline ${theme.textSecondary}`}>
                                        Open website
                                    </a>
                                )}
                            </div>
                        )
                    })}
                </div>

                {/* Empty State */}
                {visibleLinks.length === 0 && (
                    <div className={`text-center py-12 ${theme.textSecondary}`}>
                        <LinkIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>No links available</p>
                    </div>
                )}

                {/* Social Media Icons Row (Linktree-style) */}
                {bioPage.social_links && Object.keys(bioPage.social_links).length > 0 && (
                    <div className="flex justify-center items-center gap-5 mt-10">
                        {Object.entries(bioPage.social_links).map(([platform, url]) => {
                            if (!url) return null
                            const iconClass = `w-6 h-6 ${theme.textPrimary} opacity-70 hover:opacity-100 transition-opacity`
                            const pl = platform.toLowerCase()
                            const IconComponent = socialIconMap[pl]

                            if (IconComponent) {
                                return (
                                    <a key={platform} href={url} target="_blank" rel="noopener noreferrer" className="hover:scale-110 transition-transform">
                                        <IconComponent className={iconClass} />
                                    </a>
                                )
                            }

                            return (
                                <a key={platform} href={url} target="_blank" rel="noopener noreferrer" className="hover:scale-110 transition-transform">
                                    <span className={`text-xl ${theme.textPrimary} opacity-70 hover:opacity-100`}>{getSocialEmoji(platform)}</span>
                                </a>
                            )
                        })}
                    </div>
                )}

                {/* Branding */}
                {bioPage.show_branding && (
                    <div className="mt-8 text-center">
                        <Link href="/" className={`inline-flex items-center gap-2 ${theme.textSecondary} opacity-60 hover:opacity-100 transition-opacity text-sm`}>
                            <LinkIcon className="w-4 h-4" />
                            <span>Powered by SEOLnk</span>
                        </Link>
                    </div>
                )}
            </div>

            {/* Sensitive Content Modal */}
            {sensitiveConfirmLink && (
                <div role="dialog" aria-modal="true" aria-labelledby="bio-sensitive-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="max-w-sm w-full bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-4 text-center">
                            <ShieldAlert className="w-8 h-8 text-white mx-auto mb-2" />
                            <h3 id="bio-sensitive-title" className="text-lg font-bold text-white">Sensitive Content</h3>
                        </div>
                        <div className="p-5 space-y-4">
                            <p className="text-center text-sm text-slate-600 dark:text-slate-300">
                                The link &quot;<span className="font-semibold">{sensitiveConfirmLink.title}</span>&quot; has been marked as containing sensitive content.
                            </p>
                            <div className="flex gap-3">
                                <button onClick={() => setSensitiveConfirmLink(null)} className="flex-1 py-2.5 px-4 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-slate-300 font-medium rounded-xl text-sm hover:bg-slate-200 dark:hover:bg-zinc-700 transition-all">Cancel</button>
                                {sensitiveDestination ? (
                                    <a href={sensitiveDestination.href} target={sensitiveDestination.target} rel="noopener noreferrer"
                                        onClick={() => trackLinkClick(sensitiveConfirmLink, sensitiveDestination.canOfferWebFallback)}
                                        className="flex-1 py-2.5 px-4 bg-gradient-to-r from-amber-500 to-orange-500 text-center text-white font-semibold rounded-xl text-sm hover:from-amber-600 hover:to-orange-600 transition-all">
                                        {sensitiveDestination.appName ? `Open ${sensitiveDestination.appName}` : 'Continue'}
                                    </a>
                                ) : (
                                    <button onClick={() => {
                                        setSensitiveConfirmLink(null)
                                        openPasswordPrompt(sensitiveConfirmLink)
                                    }} className="flex-1 py-2.5 px-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold rounded-xl text-sm hover:from-amber-600 hover:to-orange-600 transition-all">
                                        Continue
                                    </button>
                                )}
                            </div>
                            {sensitiveDestination?.canOfferWebFallback && webFallbackLinkId === sensitiveConfirmLink.id && (
                                <a href={sensitiveDestination.webUrl} className="block text-center text-sm underline">Open website</a>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Password Modal */}
            {passwordPromptLink && (
                <div role="dialog" aria-modal="true" aria-labelledby="bio-password-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="max-w-sm w-full bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="bg-gradient-to-r from-purple-500 to-indigo-500 p-4 text-center">
                            <Lock className="w-8 h-8 text-white mx-auto mb-2" />
                            <h3 id="bio-password-title" className="text-lg font-bold text-white">{unlockedDestination ? 'Link unlocked' : 'Password Required'}</h3>
                        </div>
                        <div className="p-5 space-y-4">
                            {unlockedDestination ? (
                                <p role="status" className="text-center text-sm text-slate-600 dark:text-slate-300">{passwordPromptLink.title}</p>
                            ) : (
                                <div className="space-y-3">
                                    <p className="text-center text-sm text-slate-600 dark:text-slate-300">
                                        &quot;<span className="font-semibold">{passwordPromptLink.title}</span>&quot; is password protected.
                                    </p>
                                    <input type="password" value={passwordInput} onChange={(e) => { setPasswordInput(e.target.value); setPasswordError(null) }} onKeyDown={(e) => e.key === 'Enter' && handlePasswordSubmit()} placeholder="Enter password" className="w-full px-4 py-3 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm bg-slate-50 dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all" autoFocus />
                                    {passwordError && <p role="alert" className="text-xs text-red-500 text-center">{passwordError}</p>}
                                </div>
                            )}
                            <div className="flex gap-3">
                                <button onClick={() => { setPasswordPromptLink(null); setPasswordInput(''); setPasswordError(null) }} className="flex-1 py-2.5 px-4 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-slate-300 font-medium rounded-xl text-sm hover:bg-slate-200 dark:hover:bg-zinc-700 transition-all">{unlockedDestination ? 'Close' : 'Cancel'}</button>
                                {unlockedDestination ? (
                                    <a href={unlockedDestination.href} target={unlockedDestination.target} rel="noopener noreferrer"
                                        onClick={() => trackLinkClick(passwordPromptLink, unlockedDestination.canOfferWebFallback)}
                                        className="flex-1 py-2.5 px-4 bg-gradient-to-r from-purple-500 to-indigo-500 text-center text-white font-semibold rounded-xl text-sm hover:from-purple-600 hover:to-indigo-600 transition-all">
                                        {unlockedDestination.appName ? `Open ${unlockedDestination.appName}` : 'Open link'}
                                    </a>
                                ) : (
                                    <button onClick={handlePasswordSubmit} disabled={!passwordInput || passwordVerifying} className="flex-1 py-2.5 px-4 bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-semibold rounded-xl text-sm hover:from-purple-600 hover:to-indigo-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                                        {passwordVerifying ? (<><Loader2 className="w-4 h-4 animate-spin" /> Verifying...</>) : 'Unlock'}
                                    </button>
                                )}
                            </div>
                            {unlockedDestination?.canOfferWebFallback && webFallbackLinkId === passwordPromptLink.id && (
                                <a href={unlockedDestination.webUrl} className="block text-center text-sm underline">Open website</a>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
