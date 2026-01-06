'use client';

import { useState } from 'react';
import { Item } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X, ArrowRight, ShoppingCart } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function ItemSearch({ items }: { items: Item[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [foundItem, setFoundItem] = useState<Item | null>(null);
  const [searchAttempted, setSearchAttempted] = useState(false);

  const handleSearch = () => {
    setSearchAttempted(true);
    const query = searchQuery.toLowerCase().replace('#', '').trim();
    if (!query) {
        setFoundItem(null);
        return;
    }
    const result = items.find((item) => item.itemNumber.toString() === query);
    setFoundItem(result || null);
  };

  const handleReset = () => {
    setSearchQuery('');
    setFoundItem(null);
    setSearchAttempted(false);
  };

  return (
    <div className="w-full space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Enter item number (e.g., 20)"
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7"
              onClick={handleReset}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <Button onClick={handleSearch}>Search</Button>
      </div>
      
      {searchAttempted && foundItem && (
        <div className="bg-secondary/50 rounded-lg p-4 flex flex-col sm:flex-row items-center gap-4">
          {foundItem.imageUrl && (
            <Image 
                src={foundItem.imageUrl}
                alt={foundItem.title}
                width={80}
                height={80}
                className="rounded-md object-cover aspect-square border"
                data-ai-hint={foundItem.imageHint}
            />
          )}
          <div className="flex-1 text-center sm:text-left">
            <p className="font-bold">Item #{foundItem.itemNumber}: {foundItem.title}</p>
            <p className="text-sm text-muted-foreground flex items-center justify-center sm:justify-start gap-1">
                <ShoppingCart className="h-4 w-4" />
                {foundItem.platform}
            </p>
          </div>
          <Button asChild>
            <Link href={foundItem.finalUrl} target="_blank" rel="noopener noreferrer">
              {foundItem.ctaLabel}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      )}

      {searchAttempted && !foundItem && (
         <div className="text-center text-muted-foreground py-4">
            <p>No item found for &quot;{searchQuery}&quot;. Please check the number and try again.</p>
         </div>
      )}
    </div>
  );
}
