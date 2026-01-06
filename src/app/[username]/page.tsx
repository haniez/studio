'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import {
  collection,
  query,
  getDoc,
  doc,
  orderBy,
} from 'firebase/firestore';
import { db } from '@/firebase/client';
import { useCollection } from '@/firebase/firestore/use-collection';
import type { UserProfile, Item } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Search, Star } from 'lucide-react';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import Image from 'next/image';
import { Button } from '@/components/ui/button';

function FeaturedItemButton({ item }: { item: Item }) {
  const ctaLabel = `Buy from ${item.platform}`;
  return (
    <Button asChild variant="outline" className="justify-start w-full sm:w-auto">
        <a href={item.finalUrl} target="_blank" rel="noopener noreferrer">
            <span className="font-semibold mr-2">#{item.itemNumber}</span>
            <span className="truncate text-muted-foreground">{ctaLabel}</span>
        </a>
    </Button>
  );
}

function ItemCard({ item }: { item: Item }) {
  const ctaLabel = `Buy from ${item.platform}`;
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <a href={item.finalUrl} target="_blank" rel="noopener noreferrer">
          <div className="aspect-square relative bg-muted">
            {item.imageUrl && (
              <Image
                src={item.imageUrl}
                alt={item.title}
                fill
                className="object-cover"
              />
            )}
          </div>
          <div className="p-4 space-y-2">
            <p className="font-semibold text-sm truncate">{`#${item.itemNumber} - ${item.title}`}</p>
            <Button className="w-full">{ctaLabel}</Button>
          </div>
        </a>
      </CardContent>
    </Card>
  );
}

function ProfileHeaderSkeleton() {
  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <Skeleton className="h-24 w-24 rounded-full" />
      <div className="space-y-2 text-center sm:text-left">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-5 w-64 mt-1" />
      </div>
    </div>
  );
}

function ItemsGridSkeleton() {
  return (
    <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-0">
            <Skeleton className="aspect-square w-full" />
            <div className="p-4 space-y-2">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          </CardContent>
        </Card>
      ))}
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
        // Step 1: Look up the UID from the usernames collection (case-insensitive)
        const usernameRef = doc(db, 'usernames', username.toLowerCase());
        const usernameSnap = await getDoc(usernameRef);

        if (!usernameSnap.exists()) {
          setError('This store is no longer available.');
          setUserProfile(null);
        } else {
          const { uid } = usernameSnap.data();
          // Step 2: Use the UID to fetch the user's profile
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
        // This will catch actual errors, including permission errors if they still occur
        if ((e as any).code === 'permission-denied') {
             setError('You do not have permission to view this profile.');
        } else {
            setError('An error occurred while fetching the profile.');
        }
      } finally {
        setIsLoadingProfile(false);
      }
    };

    fetchUserProfile();
  }, [username]);

  const itemsQuery = useMemo(() => {
    if (!userProfile) return null;
    // We only sort by itemNumber. All filtering is done on the client.
    return query(
      collection(db, `users/${userProfile.id}/products`),
      orderBy('itemNumber', 'asc')
    );
  }, [userProfile]);

  const { data: allItems, isLoading: isLoadingItems } = useCollection<Item>(itemsQuery);

  const activeItems = useMemo(() => {
    if (!allItems) return [];
    return allItems.filter(item => item.isActive);
  }, [allItems]);

  const featuredItems = useMemo(() => {
    return activeItems.filter(item => item.isFeatured).slice(0,3);
  }, [activeItems]);

  const searchResults = useMemo(() => {
    if (!search) return null; // If no search, we don't show search results.
    if (!activeItems) return [];
    
    const searchTerm = search.replace('#', '').trim().toLowerCase();
    if (!searchTerm) return [];

    return activeItems.filter(item => {
      const isItemNumberMatch = String(item.itemNumber) === searchTerm;
      const isTitleMatch = item.title.toLowerCase().includes(searchTerm);
      const isPlatformMatch = item.platform.toLowerCase().includes(searchTerm);
      
      return isItemNumberMatch || isTitleMatch || isPlatformMatch;
    });
  }, [activeItems, search]);


  const userInitial = userProfile?.displayName?.charAt(0).toUpperCase() || '?';

  return (
    <div className="container max-w-5xl mx-auto py-8 px-4">
      <div className="space-y-8">
        {isLoadingProfile ? (
          <ProfileHeaderSkeleton />
        ) : userProfile ? (
          <header className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <Avatar className="h-24 w-24">
              <AvatarImage src={userProfile.avatarUrl} alt={userProfile.displayName} />
              <AvatarFallback>{userInitial}</AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <h1 className="text-3xl font-bold">{userProfile.displayName}</h1>
              <p className="text-muted-foreground">@{userProfile.username}</p>
              {userProfile.bio && <p className="text-sm max-w-md">{userProfile.bio}</p>}
            </div>
          </header>
        ) : (
          <div className="text-center py-12">
            <p className="text-lg font-semibold text-destructive">{error || 'This user does not exist.'}</p>
          </div>
        )}
        
        {userProfile && (
          <>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by item #, product name, or platform..."
                className="w-full pl-10 text-lg py-6"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            
            {(isLoadingItems && !allItems) && <ItemsGridSkeleton />}
            
            {searchResults ? (
              // Display search results
              <div className="space-y-4">
                  <h2 className="text-xl font-bold">Search Results</h2>
                  {searchResults.length > 0 ? (
                      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                          {searchResults.map(item => <ItemCard key={item.id} item={item} />)}
                      </div>
                  ) : (
                      <div className="text-center py-12">
                          <p className="text-muted-foreground">No items found for your search.</p>
                      </div>
                  )}
              </div>
            ) : (
              // Display featured and regular items when not searching
              <>
                {featuredItems.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-xl font-bold flex items-center gap-2"><Star className="text-yellow-500" /> Featured Items</h2>
                    <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
                      {featuredItems.map(item => <FeaturedItemButton key={item.id} item={item} />)}
                    </div>
                  </div>
                )}

                {!isLoadingItems && activeItems?.length === 0 && (
                   <div className="text-center py-12">
                      <p className="text-muted-foreground">This seller hasn't added any items yet.</p>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
