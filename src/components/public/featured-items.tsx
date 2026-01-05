'use client';

import type { Item, UserProfile } from '@/lib/types';
import Image from 'next/image';

type FeaturedItemsProps = {
  user: UserProfile;
  items: Item[];
};

export default function FeaturedItems({ user, items }: FeaturedItemsProps) {
  const featuredItems = items.filter(item => item.isFeatured && item.isActive);

  if (featuredItems.length === 0) {
    return null;
  }

  return (
    <div className="w-full mt-8">
      <h2 className="text-lg font-semibold mb-4 text-center">Featured Items</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {featuredItems.map(item => (
          <a
            key={item.id}
            href={item.finalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-lg overflow-hidden border bg-card shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="relative aspect-video">
              <Image
                src={item.imageUrl || `https://picsum.photos/seed/${item.id}/400/225`}
                alt={item.title}
                fill
                className="object-cover"
                data-ai-hint={item.imageHint}
              />
            </div>
            <div className="p-4">
              <p className="font-semibold text-sm truncate">{item.title}</p>
              <p className="text-xs text-muted-foreground">Item #{item.itemNumber}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
