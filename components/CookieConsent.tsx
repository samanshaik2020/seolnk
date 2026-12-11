'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Cookie } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCookieConsent } from '@/hooks/useCookieConsent';

export function CookieConsent() {
    const [showBanner, setShowBanner] = useState(false);
    const [isVisible, setIsVisible] = useState(false);

    const { isLoading, isPending, acceptCookies, rejectCookies } = useCookieConsent();

    useEffect(() => {
        if (isLoading || !isPending) return;
        const showTimer = setTimeout(() => setShowBanner(true), 1000);
        const animationTimer = setTimeout(() => setIsVisible(true), 1100);
        return () => {
            clearTimeout(showTimer);
            clearTimeout(animationTimer);
        };
    }, [isLoading, isPending]);

    const closeBanner = () => {
        setIsVisible(false);
        setTimeout(() => setShowBanner(false), 300);
    };

    if (!showBanner || !isPending) return null;

    return (
        <div
            className={`fixed bottom-0 left-0 right-0 z-[100] transition-all duration-300 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
                }`}
        >
            <div className="bg-background/95 backdrop-blur-lg border-t shadow-2xl">
                <div className="container mx-auto px-4 py-4 sm:py-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        {/* Icon and Text */}
                        <div className="flex items-start gap-3 flex-1">
                            <div className="p-2 rounded-lg bg-primary/10 flex-shrink-0">
                                <Cookie className="h-5 w-5 text-primary" />
                            </div>
                            <div className="flex-1">
                                <h3 className="font-semibold text-sm sm:text-base mb-1">
                                    We Value Your Privacy
                                </h3>
                                <p className="text-xs sm:text-sm text-muted-foreground">
                                    We use cookies to enhance your experience, analyze site traffic, and provide personalized content.
                                    By clicking &quot;Accept All&quot;, you consent to our use of cookies.
                                    {' '}
                                    <Link href="/privacy" className="text-primary hover:underline font-medium">
                                        Learn more
                                    </Link>
                                </p>
                            </div>
                        </div>

                        {/* Buttons */}
                        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => { rejectCookies(); closeBanner(); }}
                                className="flex-1 sm:flex-none"
                            >
                                Reject Non-Essential
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => { acceptCookies(); closeBanner(); }}
                                className="flex-1 sm:flex-none"
                            >
                                Accept All
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
