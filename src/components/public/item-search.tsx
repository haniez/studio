'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, ExternalLink, X, Loader2 } from 'lucide-react';
import type { Item } from '@/lib/types';
import Image from 'next/image';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { collection } from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';

export default function ItemSearch({ items }: { items: Item[] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const firestore = useFirestore();
  const { user } = useUser();

  const activeItems = useMemo(
    () => items.filter((item) => item.isActive),
    [items]
  );

  const searchResult = useMemo(() => {
    if (!searchTerm) return null;
    return activeItems.find(
      (item) => item.itemNumber.toString() === searchTerm.replace('#', '')
    );
  }, [searchTerm, activeItems]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm) return;
    setIsSearching(true);
    // Simulate a small delay for user feedback
    setTimeout(() => setIsSearching(false), 300);
  };

  const handleLinkClick = (item: Item) => {
    if (firestore && item.id && user?.uid) {
       const eventLogRef = collection(firestore, 'event_logs');
        addDocumentNonBlocking(eventLogRef, {
            productId: item.id,
            userId: user.uid,
            eventType: 'click',
            eventTime: new Date().toISOString(),
        });
    }
    window.open(item.finalUrl, '_blank');
  };

  const clearSearch = () => {
    setSearchTerm('');
    setIsSearching(false);
    inputRef.current?.focus();
  };

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="Search by item number..."
            className="pl-10 text-lg h-14"
          />
          {searchTerm && (
             <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
                onClick={clearSearch}
            >
                <X className="h-5 w-5 text-muted-foreground" />
             </Button>
          )}
        </div>
      </form>
      
      {isSearching ? (
        <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : searchTerm && searchResult ? (
        <div className="bg-muted/50 p-4 rounded-lg flex flex-col sm:flex-row items-start sm:items-center gap-4 animate-in fade-in-50">
          {searchResult.imageUrl && (
            <Image
              src={searchResult.imageUrl}
              alt={searchResult.title}
              width={64}
              height={64}
              className="rounded-md border bg-background object-cover aspect-square"
              data-ai-hint={searchResult.imageHint}
            />
          )}
          <div className="flex-1">
            <p className="font-bold text-lg text-primary">#{searchResult.itemNumber}</p>
            <p className="font-medium">{searchResult.title}</p>
            {searchResult.caption && (
              <p className="text-sm text-muted-foreground mt-1">{searchResult.caption}</p>
            )}
          </div>
          <Button onClick={() => handleLinkClick(searchResult)} className="w-full sm:w-auto">
            {searchResult.ctaLabel || 'View Item'}
            <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </div>
      ) : searchTerm && !searchResult ? (
        <div className="text-center p-8 text-muted-foreground animate-in fade-in-50">
          <p>No item found for <span className="font-bold text-foreground">#{searchTerm}</span>.</p>
          <p className="text-sm">Please check the item number and try again.</p>
        </div>
      ) : null}
    </div>
  );
}
