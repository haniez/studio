'use client';

import type { Item } from '@/lib/types';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '../ui/button';
import { ExternalLink } from 'lucide-react';

export default function FeaturedItems({ items }: { items: Item[] }) {
  const featuredItems = items.filter((item) => item.isFeatured);

  if (featuredItems.length === 0) {
    return null;
  }

  return (
    <div className="w-full mt-8">
      <h2 className="text-lg font-semibold text-center mb-4 font-headline">
        Featured Items
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {featuredItems.map((item) => (
          <div key={item.id} className="relative group overflow-hidden rounded-lg bg-card border shadow-sm flex flex-col">
            {item.imageUrl && (
              <Image
                src={item.imageUrl}
                alt={item.title}
                width={400}
                height={400}
                className="object-cover w-full h-48 group-hover:scale-105 transition-transform duration-300"
                data-ai-hint={item.imageHint}
              />
            )}
            <div className="p-4 flex flex-col flex-1">
              <p className="text-xs text-muted-foreground">#{item.itemNumber}</p>
              <h3 className="font-semibold text-base leading-tight truncate flex-1 mb-2" title={item.title}>
                {item.title}
              </h3>
              <Button asChild className="w-full mt-auto">
                <a href={item.finalUrl} target="_blank" rel="noopener noreferrer">
                  {item.ctaLabel} <ExternalLink className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
