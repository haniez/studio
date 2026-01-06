'use client';

import type { Item } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { ShoppingCart } from 'lucide-react';

export default function FeaturedItems({ items }: { items: Item[] }) {
    const featuredItems = items.filter(item => item.isFeatured && item.isActive);

    if (featuredItems.length === 0) {
        return null;
    }

    return (
        <div className="w-full mt-8">
            <h2 className="text-lg font-semibold text-center mb-4">Featured Items</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {featuredItems.map(item => (
                    <Card key={item.id} className="flex flex-col">
                         {item.imageUrl && (
                            <div className="aspect-square relative w-full">
                               <Image
                                    src={item.imageUrl}
                                    alt={item.title}
                                    fill
                                    className="object-cover rounded-t-lg"
                                    data-ai-hint={item.imageHint}
                                />
                            </div>
                        )}
                        <CardHeader className="flex-1 pb-2">
                            <CardTitle className="text-base leading-snug">#{item.itemNumber}: {item.title}</CardTitle>
                        </CardHeader>
                        <CardFooter>
                            <Button asChild className="w-full">
                                <a href={item.finalUrl} target="_blank" rel="noopener noreferrer">
                                    <ShoppingCart className="mr-2 h-4 w-4" />
                                    {item.ctaLabel}
                                </a>
                            </Button>
                        </CardFooter>
                    </Card>
                ))}
            </div>
        </div>
    );
}
