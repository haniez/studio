'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, ShoppingCart, X } from 'lucide-react';
import type { Item } from '@/lib/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export default function ItemSearch({ items }: { items: Item[] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const numericSearchTerm = parseInt(searchTerm.replace('#', ''));
    if (isNaN(numericSearchTerm)) return;

    const foundItem = items.find(
      (item) => item.itemNumber === numericSearchTerm
    );
    setSelectedItem(foundItem || null);
  };

  const clearSearch = () => {
    setSearchTerm('');
    setSelectedItem(null);
  };

  const isSearching = !!selectedItem;

  return (
    <div className="w-full">
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search by item number (e.g., 20)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 text-base"
          />
          {searchTerm && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
              onClick={clearSearch}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <Button type="submit" className="px-6">
          Search
        </Button>
      </form>
      
      {isSearching && selectedItem && (
        <Dialog open={isSearching} onOpenChange={() => setSelectedItem(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedItem.title}</DialogTitle>
              <DialogDescription>
                Item #{selectedItem.itemNumber}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
                {selectedItem.imageUrl && (
                    <Image 
                        src={selectedItem.imageUrl}
                        alt={selectedItem.title}
                        width={400}
                        height={400}
                        className="w-full h-auto object-cover rounded-lg mb-4"
                        data-ai-hint={selectedItem.imageHint}
                    />
                )}
                 {selectedItem.caption && (
                    <p className="text-muted-foreground mb-4">{selectedItem.caption}</p>
                )}
            </div>
            <Button asChild className="w-full">
                <a href={selectedItem.finalUrl} target="_blank" rel="noopener noreferrer">
                    <ShoppingCart className="mr-2"/>
                    {selectedItem.ctaLabel}
                </a>
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
