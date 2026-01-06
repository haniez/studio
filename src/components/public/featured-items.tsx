'use client';

import type { Item, UserProfile } from '@/lib/types';
import { useMemo } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { ExternalLink, Star } from 'lucide-react';
import { useFirestore, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';

export default function FeaturedItems({ user, items }: { user: UserProfile, items: Item[] }) {
    const firestore = useFirestore();
    const { user: authUser } = useUser();

    const featuredItems = useMemo(() => {
        return items.filter(item => item.isFeatured && item.isActive)
                    .sort((a, b) => a.itemNumber - b.itemNumber);
    }, [items]);

    const handleLinkClick = (item: Item) => {
        if (firestore && item.id && authUser?.uid) {
            const eventLogRef = collection(firestore, 'event_logs');
            addDocumentNonBlocking(eventLogRef, {
                productId: item.id,
                userId: authUser.uid,
                eventType: 'click',
                eventTime: new Date().toISOString(),
            });
        }
        window.open(item.finalUrl, '_blank');
    };

    if (featuredItems.length === 0) {
        return null;
    }

    return (
        <div className="w-full mt-8 animate-in fade-in-50">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                <Star className="text-accent h-5 w-5" />
                Featured Items
            </h2>
            <div className="grid gap-4">
                {featuredItems.map(item => (
                    <div key={item.id} className="bg-card p-4 rounded-lg shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-4">
                         {item.imageUrl && (
                            <Image
                                src={item.imageUrl}
                                alt={item.title}
                                width={56}
                                height={56}
                                className="rounded-md border bg-muted object-cover aspect-square"
                                data-ai-hint={item.imageHint}
                            />
                        )}
                        <div className="flex-1">
                            <p className="font-bold text-primary">#{item.itemNumber}</p>
                            <p className="font-medium">{item.title}</p>
                             {item.caption && (
                                <p className="text-sm text-muted-foreground mt-1">{item.caption}</p>
                            )}
                        </div>
                        <Button onClick={() => handleLinkClick(item)} variant="secondary" className="w-full sm:w-auto">
                            {item.ctaLabel || 'View Item'}
                            <ExternalLink className="ml-2 h-4 w-4" />
                        </Button>
                    </div>
                ))}
            </div>
        </div>
    );
}
