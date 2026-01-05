"use client";

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Search, ShoppingCart, AlertTriangle } from 'lucide-react';
import type { Item } from '@/lib/types';

const platformLogos: { [key in Item['platform']]: React.ReactNode } = {
  Shopee: (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
      <path d="M11.94.312c-1.84 0-3.54.697-4.83 1.957-2.61 2.55-2.61 6.69 0 9.24l.95.93-3.53 3.44h3.58l2.6-2.53.93.9c2.58 2.5 6.75 2.5 9.33 0 2.58-2.5 2.58-6.61 0-9.11C19.24.962 15.78.312 11.94.312zm4.33 7.82h-3.1v-3.1h-2.4v3.1H7.66v2.32h3.11v3.1h2.4v-3.1h3.1V8.132z"/>
    </svg>
  ),
  Lazada: (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
      <path d="M21.38 2.5H2.62A.12.12 0 0 0 2.5 2.62v18.76a.12.12 0 0 0 .12.12h18.76a.12.12 0 0 0 .12-.12V2.62a.12.12 0 0 0-.12-.12zM12.03 16.4a.5.5 0 0 1-.48-.52l.6-3.77-2.6.42a.5.5 0 0 1-.56-.43l.4-2.62a.5.5 0 0 1 .43-.56l8.83-1.42a.5.5 0 0 1 .56.43l-.4 2.62a.5.5 0 0 1-.43.56l-5.96.96.6 3.77a.5.5 0 0 1-.48.52z"/>
    </svg>
  ),
  "TikTok Shop": (
     <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
      <path d="M12.53.02C13.17 0 13.59.03 14.14.07c.54.04.98.1 1.4.18.42.09.82.2 1.22.34.39.14.77.3.11.48.33.18.65.38.95.6.3.22.58.46.84.72.26.26.5.54.71.84.2.3.4.62.57.94.17.32.32.65.45.99.13.34.24.68.34.99.1.32.18.62.26.91.08.29.14.56.2.82.05.26.09.5.12.72.03.22.05.42.06.6.01.19.02.36.02.5v.2c-.01.12-.02.24-.03.36a3.2 3.2 0 0 1-.22 1.09c-.1.35-.24.68-.42.99-.18.3-.39.59-.62.85-.24.27-.5.51-.78.73-.28.22-.58.43-.9.6-.32.18-.65.34-.99.48-.34.14-.68.26-1.02.36-.34.1-.68.18-1.01.24-.33.06-.65.11-.97.14-.32.03-.63.05-.92.06-.3.01-.58.01-.84.01s-.54 0-.84-.01c-.29-.01-.59-.03-.91-.06-.33-.03-.65-.08-.98-.14-.33-.06-.67-.13-1.01-.24-.34-.1-.68-.22-1.02-.36-.34-.14-.67-.3-.99-.48-.32-.18-.62-.38-.9-.6-.28-.22-.54-.46-.78-.73-.24-.22-.46-.46-.62-.73-.17-.27-.32-.56-.42-.85a4.3 4.3 0 0 1-.22-.99A3.2 3.2 0 0 1 2.5 15c0-.12.01-.24.02-.36a3.2 3.2 0 0 1 .12-.72c.04-.26.08-.53.12-.82.05-.29.11-.59.2-.91.08-.32.18-.64.26-.99.1-.34.21-.68.34-1.02.13-.34.28-.68.45-.99.17-.32.37-.62.57-.94.2-.32.44-.62.71-.84.26-.26.55-.5.84-.72.3-.22.62-.42.95-.6.33-.18.67-.34 1.1-.48.4-.14.8-.25 1.22-.34.42-.08.86-.14 1.4-.18C10.41.03 10.83 0 11.47.02h1.06zM8.73 20.37c0-3.32-.4-5.38-2.62-5.38H5.16v2.79h.95v-1.12h.2c1.33 0 1.2 2.22 1.2 2.71v.01zM18.84 9.25c-1.33 0-2.14 1.12-2.14 2.79v5.54h-1.2v-5.61c0-1.84.88-2.93 2.54-2.93.95 0 1.54.45 1.54 1.12h1.2c0-1.57-1.2-2.71-2.94-2.71z"/>
    </svg>
  ),
  Other: <ShoppingCart className="h-5 w-5" />,
};

export default function ItemSearch({ items }: { items: Item[] }) {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<Item | null | 'not_found'>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const itemNumber = parseInt(query.replace(/#/g, ''));
    if (isNaN(itemNumber)) {
      setResult('not_found');
      return;
    }

    const foundItem = items.find(
      (item) => item.itemNumber === itemNumber && item.status === 'active'
    );

    setResult(foundItem || 'not_found');
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Enter Item # (e.g. "20")'
            className="pl-10 text-lg h-14"
          />
        </div>
        <Button type="submit" size="lg" className="h-14">
          <span className='hidden sm:inline'>Search</span>
          <Search className="h-5 w-5 sm:hidden" />
        </Button>
      </form>

      {result && (
        <div className="transition-all duration-300 ease-in-out">
          {result === 'not_found' ? (
            <Card className="bg-destructive/10 border-destructive/50">
              <CardHeader className="flex flex-row items-center gap-3">
                <AlertTriangle className="h-8 w-8 text-destructive" />
                <div>
                  <CardTitle className="text-destructive">Item Not Found</CardTitle>
                  <p className="text-sm text-destructive/80">
                    Please double-check the item number and try again.
                  </p>
                </div>
              </CardHeader>
            </Card>
          ) : (
            <Card className="overflow-hidden transition-all duration-300 ease-in-out animate-in fade-in-50">
              <div className="flex flex-col sm:flex-row">
                <div className="sm:w-1/3 aspect-square relative">
                  <Image
                    src={result.imageUrl}
                    alt={result.title}
                    fill
                    className="object-cover"
                    data-ai-hint={result.imageHint}
                  />
                </div>
                <div className="sm:w-2/3 flex flex-col">
                  <CardHeader>
                    <CardTitle className="font-headline text-xl">
                      <span className="text-muted-foreground font-normal">#{result.itemNumber}</span> {result.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    {/* Additional content can go here if needed */}
                  </CardContent>
                  <CardFooter>
                    <Button asChild className="w-full" size="lg">
                      <a href={result.url} target="_blank" rel="noopener noreferrer">
                         {platformLogos[result.platform]} Buy from {result.platform}
                      </a>
                    </Button>
                  </CardFooter>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
