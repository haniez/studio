'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, ShoppingCart, ExternalLink, X } from 'lucide-react';
import type { Item } from '@/lib/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

export default function ItemSearch({ items }: { items: Item[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredItem, setFilteredItem] = useState<Item | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.replace('#', '').trim();
    if (!query) return;

    const foundItem = items.find(
      (item) => item.itemNumber.toString() === query
    );
    if (foundItem) {
      setFilteredItem(foundItem);
      setIsDialogOpen(true);
    } else {
      setFilteredItem(null);
      // Optionally, show a "not found" toast or message
    }
  };
  
  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSearchQuery('');
    setFilteredItem(null);
  }

  return (
    <>
      <form onSubmit={handleSearch} className="flex flex-col gap-4">
        <label htmlFor="item-search" className="text-center font-medium text-lg">
          Looking for an item?
        </label>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              id="item-search"
              type="search"
              placeholder="Enter item number (e.g. 20)"
              className="pl-10 text-base"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-28">
            Search
          </Button>
        </div>
        <p className="text-center text-sm text-muted-foreground">
          Find items your favorite seller mentioned by their item number.
        </p>
      </form>

      {filteredItem && (
        <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{filteredItem.title}</DialogTitle>
              <DialogDescription>
                Item #{filteredItem.itemNumber} - Ready to purchase from {filteredItem.platform}.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
                {filteredItem.caption && (
                    <p className="text-sm text-muted-foreground italic mb-4 p-3 bg-secondary rounded-md">
                        &quot;{filteredItem.caption}&quot;
                    </p>
                )}
                <Button asChild className="w-full">
                <a href={filteredItem.finalUrl} target="_blank" rel="noopener noreferrer">
                    {filteredItem.ctaLabel}
                    <ExternalLink className="ml-2 h-4 w-4" />
                </a>
                </Button>
            </div>
            <DialogFooter>
                <p className="text-xs text-muted-foreground/80 w-full text-center">
                    Note: This is an affiliate link. Clicking it will take you to an external website.
                </p>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
