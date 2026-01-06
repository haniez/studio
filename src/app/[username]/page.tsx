'use client';

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ItemSearch from '@/components/public/item-search';
import FeaturedItems from '@/components/public/featured-items';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import type { UserProfile, Item } from '@/lib/types';

// This component now receives user and items as props from the server layout
export default function UserPublicPage({ user, items }: { user: UserProfile; items: Item[] }) {

  return (
    <div className="relative flex flex-col items-center min-h-screen p-4 md:p-8 bg-muted/40">
      <main className="w-full max-w-2xl mx-auto flex-1 flex flex-col items-center pt-12 md:pt-16">
        <header className="flex flex-col items-center text-center mb-8">
          <Avatar className="w-24 h-24 mb-4 border-4 border-background shadow-sm">
            <AvatarImage src={user.avatarUrl} alt={user.username} />
            <AvatarFallback>
              {user.username.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <h1 className="text-2xl font-bold">@{user.username}</h1>
        </header>

        <div className="w-full p-4 md:p-6 rounded-lg bg-card shadow-sm border">
          <ItemSearch items={items} />
        </div>

        <FeaturedItems items={items} />
      </main>
      
      <footer className="w-full max-w-2xl mx-auto text-center py-4">
        {user.planId === 'free' && (
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                Powered by 
                <Link href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 font-semibold text-foreground">
                    <Logo className="h-4" />LinkItem
                </Link>
            </div>
        )}
      </footer>
    </div>
  );
}
