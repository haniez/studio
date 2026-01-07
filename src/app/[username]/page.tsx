'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import {
  collection,
  query,
  getDoc,
  doc,
  where,
  orderBy,
} from 'firebase/firestore';
import { db } from '@/firebase/client';
import { useCollection } from '@/firebase/firestore/use-collection';
import type { UserProfile } from '@/lib/types';
import { Item as ItemType } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Search, MessageCircleQuestion } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useMemoFirebase } from '@/firebase/use-memo-firebase';

function SearchResultCard({ item }: { item: ItemType }) {
  const ctaLabel = `View on ${item.platform}`;
  const placeholderImage = 'https://picsum.photos/seed/1/600/400';

  return (
    <Card className="overflow-hidden bg-background">
      <CardContent className="p-4 sm:p-6 space-y-4">
        <div className="aspect-video relative w-full bg-muted rounded-md overflow-hidden">
             <Image
                src={item.imageUrl || placeholderImage}
                alt={item.title}
                fill
                className="object-cover"
                data-ai-hint={item.imageHint}
              />
        </div>
        <div className='text-center space-y-3'>
            <p className="text-2xl font-bold">Item #{item.itemNumber}</p>
            <p className="text-muted-foreground h-10">{item.title}</p>
            <Button asChild size="lg" className="w-full">
            <a href={item.finalUrl} target="_blank" rel="noopener noreferrer">
                {ctaLabel}
            </a>
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ProfileHeaderSkeleton() {
  return (
    <div className="flex items-center gap-4">
      <Skeleton className="h-16 w-16 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-4 w-24" />
      </div>
    </div>
  );
}

export default function UserPublicPage() {
  const params = useParams();
  const username = params.username as string;
  const [search, setSearch] = useState('');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!username) return;
      setIsLoadingProfile(true);
      setError(null);
      try {
        const usernameRef = doc(db, 'usernames', username.toLowerCase());
        const usernameSnap = await getDoc(usernameRef);

        if (!usernameSnap.exists()) {
          setError('This store is no longer available.');
          setUserProfile(null);
        } else {
          const { uid } = usernameSnap.data();
          const userRef = doc(db, 'users', uid);
          const userSnap = await getDoc(userRef);

          if (userSnap.exists()) {
            setUserProfile({ id: userSnap.id, ...userSnap.data() } as UserProfile);
          } else {
            setError('User profile data not found.');
            setUserProfile(null);
          }
        }
      } catch (e) {
        console.error("Error fetching user profile:", e);
        setError('An error occurred while fetching the profile.');
      } finally {
        setIsLoadingProfile(false);
      }
    };

    fetchUserProfile();
  }, [username]);

  const itemsQuery = useMemoFirebase(() => {
    if (!userProfile) return null;
    return query(
      collection(db, `users/${userProfile.id}/products`),
      where('isActive', '==', true)
    );
  }, [userProfile]);
  
  const { data: allItems, isLoading: isLoadingItems } = useCollection<ItemType>(itemsQuery);

  const searchResults = useMemo(() => {
    if (!search || !allItems) {
        return [];
    }
    const lowercasedSearch = search.toLowerCase().trim();
    if (!lowercasedSearch) return [];

    return allItems.filter(item => {
        const itemNumMatch = String(item.itemNumber) === lowercasedSearch.replace('#', '');
        const titleMatch = item.title.toLowerCase().includes(lowercasedSearch);
        const platformMatch = item.platform.toLowerCase().includes(lowercasedSearch);
        return itemNumMatch || titleMatch || platformMatch;
    }).sort((a,b) => a.itemNumber - b.itemNumber);

  }, [search, allItems]);


  const isSearching = search.trim().length > 0;
  const userInitial = userProfile?.displayName?.charAt(0).toUpperCase() || '?';

  return (
    <div className="container max-w-2xl mx-auto py-8 sm:py-12 px-4">
      <div className="space-y-8">
        {isLoadingProfile ? (
          <ProfileHeaderSkeleton />
        ) : userProfile ? (
          <header className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={userProfile.avatarUrl} alt={userProfile.displayName} />
              <AvatarFallback>{userInitial}</AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <h1 className="text-xl font-bold">{userProfile.displayName}</h1>
              <p className="text-muted-foreground">@{userProfile.username}</p>
              {userProfile.bio && <p className="text-sm">{userProfile.bio}</p>}
            </div>
          </header>
        ) : (
          <div className="text-center py-12">
            <p className="text-lg font-semibold text-destructive">{error || 'This user does not exist.'}</p>
          </div>
        )}

        {userProfile && (
          <div className="space-y-12">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold">Enter the item number given by the seller</h2>
              <p className="text-muted-foreground">Example: Item No. 10</p>
            </div>

            <div className="space-y-2">
               <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    type="search"
                    placeholder="Search by item #, product name, or platform..."
                    className="w-full pl-10 text-lg py-7 text-center font-semibold"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    autoFocus
                />
                </div>
                 <p className="text-xs text-muted-foreground text-center px-4">Item numbers are the fastest way to find products.</p>
            </div>

            <div className="min-h-[200px] space-y-4">
              {isSearching ? (
                // SEARCH RESULTS VIEW
                isLoadingItems ? (
                  <div className="flex justify-center items-center h-full">
                    <Skeleton className="h-48 w-full max-w-sm" />
                  </div>
                ) : searchResults.length > 0 ? (
                    searchResults.map(item => <SearchResultCard key={item.id} item={item} />)
                ) : (
                  <div className="text-center py-12 bg-muted/50 rounded-lg">
                    <p className="font-semibold">Item not found</p>
                    <p className="text-sm text-muted-foreground mt-1">Please check the item number with the seller and try again.</p>
                  </div>
                )
              ) : (
                // DEFAULT EMPTY STATE (BEFORE SEARCH)
                <div className="text-center py-12 bg-muted/50 rounded-lg">
                    <MessageCircleQuestion className="mx-auto h-10 w-10 text-muted-foreground" />
                    <p className="mt-4 font-semibold">Waiting for item number</p>
                    <p className="text-sm text-muted-foreground mt-1">Ask the seller for an item number and enter it above.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
