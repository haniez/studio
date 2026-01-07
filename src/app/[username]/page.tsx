'use client';

import { useState, useEffect, useMemo } from 'react';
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
import { Search, Star, MessageCircleQuestion } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

function FeaturedItemButton({ item, onSelect }: { item: ItemType; onSelect: (itemNumber: string) => void; }) {
  const ctaLabel = `View on ${item.platform}`;
  return (
    <div className="text-left">
      <div className="flex items-center justify-between mb-2">
        <span className="font-bold text-sm">Item #{item.itemNumber}</span>
      </div>
      <p className="font-normal text-muted-foreground text-sm truncate h-10">{item.title}</p>
      <Button
        asChild
        variant="secondary"
        className="w-full mt-2"
        onClick={() => onSelect(String(item.itemNumber))}
      >
        <a href={item.finalUrl} target="_blank" rel="noopener noreferrer">
          {ctaLabel}
        </a>
      </Button>
    </div>
  );
}

function SearchResultCard({ item }: { item: ItemType }) {
  const ctaLabel = `View on ${item.platform}`;
  return (
    <Card className="overflow-hidden bg-background">
      <CardContent className="p-6 space-y-3 text-center">
        <p className="text-2xl font-bold">Item #{item.itemNumber}</p>
        <p className="text-muted-foreground h-10">{item.title}</p>
        <Button asChild size="lg" className="w-full">
          <a href={item.finalUrl} target="_blank" rel="noopener noreferrer">
            {ctaLabel}
          </a>
        </Button>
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

  const itemsQuery = useMemo(() => {
    if (!userProfile) return null;
    const itemNumberSearch = parseInt(search.replace('#', '').trim(), 10);
    
    // If there's a valid number search, query for that number specifically
    if (!isNaN(itemNumberSearch)) {
        return query(
            collection(db, `users/${userProfile.id}/products`),
            where('itemNumber', '==', itemNumberSearch),
            where('isActive', '==', true)
        );
    }

    // If no search, fetch all active items to filter for featured on the client
    return query(
      collection(db, `users/${userProfile.id}/products`),
      where('isActive', '==', true)
    );
  }, [userProfile, search]);

  const { data: items, isLoading: isLoadingItems } = useCollection<ItemType>(itemsQuery);
  
  const isSearching = search.trim().length > 0 && !isNaN(parseInt(search.trim().replace('#',''),10));
  
  const searchResult = useMemo(() => {
      if (isSearching && items?.length === 1) {
        return items[0];
      }
      return null;
  }, [isSearching, items]);

  const featuredItems = useMemo(() => {
    if (!isSearching && items) {
      // Sort on the client to avoid needing a composite index
      return items
        .filter(item => item.isFeatured)
        .sort((a, b) => a.itemNumber - b.itemNumber)
        .slice(0, 3);
    }
    return [];
  }, [isSearching, items]);


  const userInitial = userProfile?.displayName?.charAt(0).toUpperCase() || '?';

  const handleFeatureSelect = (itemNumber: string) => {
    setSearch(itemNumber);
  }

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
                    placeholder="Item number (e.g. 10)"
                    className="w-full pl-10 text-lg py-7 text-center font-semibold"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    autoFocus
                />
                </div>
                 <p className="text-xs text-muted-foreground text-center px-4">Search is based on item number. Product name is optional.</p>
            </div>

            <div className="min-h-[200px]">
              {isSearching ? (
                // SEARCH RESULTS VIEW
                isLoadingItems ? (
                  <div className="flex justify-center items-center h-full">
                    <Skeleton className="h-48 w-full max-w-sm" />
                  </div>
                ) : searchResult ? (
                  <SearchResultCard item={searchResult} />
                ) : (
                  <div className="text-center py-12 bg-muted/50 rounded-lg">
                    <p className="font-semibold">Item not found</p>
                    <p className="text-sm text-muted-foreground mt-1">Please check the item number with the seller and try again.</p>
                  </div>
                )
              ) : (
                // DEFAULT VIEW (Featured Items or Empty State)
                isLoadingItems ? (
                   <div className="flex justify-center items-center h-full">
                        <p className="text-muted-foreground">Loading items...</p>
                    </div>
                ) : featuredItems.length > 0 ? (
                  <div className="space-y-4">
                    <div className="text-center">
                        <h3 className="font-bold flex items-center justify-center gap-2">
                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                            Featured Items
                        </h3>
                        <p className="text-xs text-muted-foreground">Quick access to items the seller mentions most.</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {featuredItems.map(item => (
                        <Card key={item.id} className="bg-muted/50">
                           <CardContent className="p-4">
                             <FeaturedItemButton item={item} onSelect={handleFeatureSelect} />
                           </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 bg-muted/50 rounded-lg">
                     <MessageCircleQuestion className="mx-auto h-10 w-10 text-muted-foreground" />
                     <p className="mt-4 font-semibold">Waiting for item number</p>
                     <p className="text-sm text-muted-foreground mt-1">Ask the seller for an item number and enter it above.</p>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
