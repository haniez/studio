'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { ShoppingCart } from 'lucide-react';
import type { Item } from '@/lib/types';
import Link from 'next/link';

export default function FeaturedItems({ items }: { items: Item[] }) {
  const featuredItems = items.filter((item) => item.isFeatured);

  if (featuredItems.length === 0) {
    return null;
  }

  return (
    <div className="w-full mt-8">
      <h2 className="text-lg font-semibold mb-4 text-center">Featured Items</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {featuredItems.map((item) => (
          <Card key={item.id} className="overflow-hidden flex flex-col">
            <CardContent className="p-4 flex-1">
              {item.imageUrl && (
                <div className="aspect-square relative w-full mb-4">
                    <Image
                    src={item.imageUrl}
                    alt={item.title}
                    fill
                    className="rounded-md object-cover"
                    />
                </div>
              )}
              <div className='text-center'>
                <p className="font-bold">#{item.itemNumber}</p>
                <p className="font-medium truncate">{item.title}</p>
              </div>
            </CardContent>
            <CardFooter className="p-2">
              <Button asChild className="w-full">
                <Link href={item.finalUrl} target="_blank">
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  {item.ctaLabel}
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
