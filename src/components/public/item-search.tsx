'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Search, ShoppingCart } from 'lucide-react';
import type { Item } from '@/lib/types';
import Link from 'next/link';

export default function ItemSearch({ items }: { items: Item[] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResult, setSearchResult] = useState<Item | null>(null);
  const [error, setError] = useState('');

  const handleSearch = () => {
    setError('');
    setSearchResult(null);
    const term = searchTerm.replace('#', '').trim();
    if (!term) return;

    const foundItem = items.find((item) => item.itemNumber.toString() === term);

    if (foundItem) {
      setSearchResult(foundItem);
    } else {
      setError(`Item #${term} not found. Please check the number and try again.`);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    if (searchResult || error) {
      setSearchResult(null);
      setError('');
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-4">
      <div className="flex gap-2">
        <Input
          type="text"
          placeholder="Search by item number (e.g., 20)"
          value={searchTerm}
          onChange={handleInputChange}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          className="flex-1"
          autoFocus
        />
        <Button onClick={handleSearch} className="w-28">
          <Search className="mr-2 h-4 w-4" />
          Search
        </Button>
      </div>

      {error && <p className="text-sm text-destructive text-center">{error}</p>}

      {searchResult && (
        <Card className="overflow-hidden">
          <CardContent className="p-4 flex flex-col sm:flex-row items-center gap-4">
            {searchResult.imageUrl && (
              <Image
                src={searchResult.imageUrl}
                alt={searchResult.title}
                width={80}
                height={80}
                className="rounded-md border bg-muted object-cover aspect-square"
              />
            )}
            <div className="flex-1 text-center sm:text-left">
              <p className="font-bold">#{searchResult.itemNumber}</p>
              <p className="font-medium truncate">{searchResult.title}</p>
              <p className="text-sm text-muted-foreground">{searchResult.platform}</p>
            </div>
            <Button asChild className="w-full sm:w-auto">
              <Link href={searchResult.finalUrl} target="_blank">
                <ShoppingCart className="mr-2 h-4 w-4" />
                {searchResult.ctaLabel}
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
