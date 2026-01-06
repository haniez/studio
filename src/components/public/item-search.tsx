'use client';

import { useState, useEffect, useRef } from 'react';
import type { Item } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { X, ShoppingCart } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import Link from 'next/link';

export default function ItemSearch({ items }: { items: Item[] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [foundItem, setFoundItem] = useState<Item | null | undefined>(
    undefined
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Auto-focus the input field on component mount
    inputRef.current?.focus();
  }, []);

  const handleSearch = () => {
    if (!searchTerm) {
      setFoundItem(undefined);
      return;
    }
    const item =
      items.find((i) => i.itemNumber.toString() === searchTerm) || null;
    setFoundItem(item);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const clearSearch = () => {
    setSearchTerm('');
    setFoundItem(undefined);
    inputRef.current?.focus();
  };

  return (
    <div className="w-full">
      <div className="relative">
        <Input
          ref={inputRef}
          type="number"
          inputMode="numeric"
          placeholder="Search item number (e.g. 20)"
          className="h-14 text-lg pr-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={handleKeyPress}
        />
        {searchTerm && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
            onClick={clearSearch}
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </Button>
        )}
      </div>
      <p className="text-sm text-center text-muted-foreground mt-2">
        Enter the item number mentioned by the seller.
      </p>

      {/* Search Result */}
      <div className="mt-6">
        {foundItem && (
          <Card className="bg-transparent border-0 shadow-none">
            <CardHeader className="p-0 text-center mb-4">
              <CardDescription>Item #{foundItem.itemNumber}</CardDescription>
              <CardTitle className="text-xl">{foundItem.title}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Button asChild className="w-full h-12 text-base font-bold" size="lg">
                <Link href={foundItem.finalUrl} target="_blank" rel="noopener noreferrer">
                   <ShoppingCart className="mr-2" />
                   {foundItem.ctaLabel || `Buy from ${foundItem.platform}`}
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {foundItem === null && (
          <div className="text-center py-4">
            <p className="text-muted-foreground">
              Item #{searchTerm} isn’t available.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
