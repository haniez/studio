import type { User } from '@/lib/types';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '../ui/button';
import { ShoppingCart } from 'lucide-react';

export default function FeaturedItems({ user }: { user: User }) {
  const featuredItems = user.items.filter(item => item.isFeatured && item.status === 'active');

  if (featuredItems.length === 0) {
    return null;
  }

  return (
    <div className="w-full mt-8">
      <h2 className="text-lg font-bold text-center mb-4 font-headline">Featured Items</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {featuredItems.map(item => (
          <div key={item.id} className="relative group overflow-hidden rounded-lg shadow-sm border bg-card">
            <Image
              src={item.imageUrl}
              alt={item.title}
              width={300}
              height={300}
              className="object-cover w-full h-48"
              data-ai-hint={item.imageHint || 'product photo'}
            />
            <div className="p-4">
              <h3 className="font-semibold text-sm truncate">{item.title}</h3>
              <p className="text-xs text-muted-foreground mb-2">Item #{item.itemNumber}</p>
              <Button asChild size="sm" className="w-full">
                <Link href={item.url} target="_blank" rel="noopener noreferrer">
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Beli Sekarang
                </Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
