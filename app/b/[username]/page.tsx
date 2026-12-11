import { Metadata } from 'next'
import BioPageClient from './BioPageClient'
import { getPublicBioPage } from '@/lib/public-bio-page'
import { isBioUsername } from '@/lib/bio-username'

interface PageProps {
    params: Promise<{ username: string }>
}

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { username } = await params
    if (!isBioUsername(username)) return { title: 'Bio Page Not Found' }

    try {
        const { bioPage, error } = await getPublicBioPage(username)
        if (!bioPage) return { title: error ? 'Bio Page' : 'Bio Page Not Found' }

        const title = bioPage.seo_title || bioPage.title
        const description = bioPage.seo_description || bioPage.description || `Check out ${bioPage.title}'s links`
        return {
            title,
            description,
            openGraph: {
                title,
                description,
                images: bioPage.avatar_url ? [{ url: bioPage.avatar_url }] : [],
                type: 'profile',
            },
            twitter: {
                card: 'summary',
                title,
                description,
                images: bioPage.avatar_url ? [bioPage.avatar_url] : [],
            },
        }
    } catch {
        return {
            title: 'Bio Page',
        }
    }
}

export default async function BioPage({ params }: PageProps) {
    const { username } = await params
    return <BioPageClient username={username} />
}
