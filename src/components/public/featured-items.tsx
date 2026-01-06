'use client';

import type { Item } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Star } from 'lucide-react';
import Link from 'next/link';

export default function FeaturedItems({ items }: { items: Item[] }) {
  const featuredItems = items.filter((item) => item.isFeatured);

  if (featuredItems.length === 0) {
    return null;
  }

  return (
    <div className="w-full mt-8">
      <h2 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center justify-center gap-2">
        <Star className="h-4 w-4" />
        Featured Items
      </h2>
      <div className="grid grid-cols-1 gap-3">
        {featuredItems.map((item) => (
          <Link
            key={item.id}
            href={item.finalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full"
          >
            <Button
              variant="outline"
              className="w-full justify-between h-14"
            >
              <span className="font-bold">Item #{item.itemNumber}</span>
              <span className="font-medium">{item.ctaLabel || `View Item`}</span>
            </Button>
          </Link>
        ))}
      </div>
    </div>
  );
}
