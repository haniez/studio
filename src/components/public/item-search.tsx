'use client';

import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, ShoppingCart } from 'lucide-react';
import type { Item } from '@/lib/types';
import Link from 'next/link';

export default function ItemSearch({ items }: { items: Item[] }) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredItem = useMemo(() => {
    if (!searchTerm) return null;
    
    // Normalize search term: remove "#" and trim whitespace
    const normalizedSearch = searchTerm.replace('#', '').trim();
    
    // Check if the search term is purely numeric
    if (/^\d+$/.test(normalizedSearch)) {
      const itemNumber = parseInt(normalizedSearch, 10);
      return items.find(item => item.itemNumber === itemNumber && item.status === 'active') || null;
    }
    
    // Fallback to text-based search (case-insensitive)
    const lowercasedSearch = normalizedSearch.toLowerCase();
    return items.find(item => item.title.toLowerCase().includes(lowercasedSearch) && item.status === 'active') || null;

  }, [searchTerm, items]);

  const getCtaLabel = (platform: Item['platform']) => {
    switch (platform) {
      case 'Shopee': return 'Beli di Shopee';
      case 'Lazada': return 'Beli di Lazada';
      case 'TikTok Shop': return 'Beli di TikTok Shop';
      default: return 'Beli Sekarang';
    }
  };

  return (
    <div className="w-full">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Cari kod item, contoh: #20 atau #22"
          className="w-full pl-10 text-base"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {searchTerm && filteredItem && (
        <div className="mt-4 p-4 border rounded-lg bg-background/50">
          <h3 className="font-semibold">{filteredItem.title}</h3>
          <p className="text-sm text-muted-foreground mb-4">Item #{filteredItem.itemNumber}</p>
          <Button asChild className="w-full">
            <Link href={filteredItem.url} target="_blank" rel="noopener noreferrer">
              <ShoppingCart className="mr-2 h-4 w-4" />
              {getCtaLabel(filteredItem.platform)}
            </Link>
          </Button>
        </div>
      )}

      {searchTerm && !filteredItem && (
        <div className="mt-4 p-4 text-center text-muted-foreground border rounded-lg bg-background/50">
            <p>Item tidak dijumpai. Semak semula kod item.</p>
        </div>
      )}
    </div>
  );
}
