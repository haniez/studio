'use client';

import { UserProfile, Item } from '@/lib/types';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { Card, CardContent } from '@/components/ui/card';

export default function FeaturedItems({ user, items }: { user: UserProfile; items: Item[] }) {
  const featuredItems = items.filter((item) => item.isFeatured);

  if (featuredItems.length === 0) {
    return null;
  }

  return (
    <div className="w-full mt-8">
      <h2 className="text-lg font-semibold mb-4 text-center">Featured Items</h2>
      <Carousel
        opts={{
          align: 'start',
          loop: featuredItems.length > 1,
        }}
        className="w-full"
      >
        <CarouselContent>
          {featuredItems.map((item) => (
            <CarouselItem key={item.id} className="md:basis-1/2 lg:basis-1/3">
              <div className="p-1">
                <Card>
                  <CardContent className="flex flex-col items-center justify-center p-4 gap-4">
                    {item.imageUrl && (
                       <Image
                        src={item.imageUrl}
                        alt={item.title}
                        width={200}
                        height={200}
                        className="rounded-lg object-cover aspect-square"
                        data-ai-hint={item.imageHint}
                      />
                    )}
                    <div className='text-center'>
                      <p className="font-semibold text-sm leading-snug">{item.title}</p>
                      <p className='text-xs text-muted-foreground'>Item #{item.itemNumber}</p>
                    </div>
                    <Button asChild className="w-full" size="sm">
                       <Link href={item.finalUrl} target="_blank" rel="noopener noreferrer">
                          {item.ctaLabel}
                          <ArrowRight className="ml-2 h-4 w-4" />
                       </Link>
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        {featuredItems.length > 1 && (
            <>
                <CarouselPrevious className="hidden sm:flex" />
                <CarouselNext className="hidden sm:flex" />
            </>
        )}
      </Carousel>
    </div>
  );
}
