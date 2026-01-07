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
import { Search, Star, Hand, MessageCircleQuestion } from 'lucide-react';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

function FeaturedItemButton({ item }: { item: Item }) {
  return (
     <Button asChild variant="outline" className="h-auto w-full justify-start p-4 text-left">
        <a href={item.finalUrl} target="_blank" rel="noopener noreferrer" className="block">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">Item #{item.itemNumber}</span>
              <span className="text-xs text-muted-foreground">{item.platform}</span>
            </div>
            <p className="font-normal text-muted-foreground truncate">{item.title}</p>
        </a>
    </Button>
  );
}

function ItemCard({ item }: { item: Item }) {
  const ctaLabel = `View on ${item.platform}`;
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4 space-y-3">
         <div className="flex items-center justify-between">
           <p className="text-lg font-bold">Item #{item.itemNumber}</p>
           <p className="text-sm text-muted-foreground">{item.platform}</p>
         </div>
        <p className="text-sm text-muted-foreground truncate h-10">{item.title}</p>
        <Button asChild className="w-full">
            <a href={item.finalUrl} target="_blank" rel="noopener noreferrer">{ctaLabel}</a>
        </Button>
      </CardContent>
    </Card>
  );
}

function ProfileHeaderSkeleton() {
  return (
    <div className="flex items-center gap-4">
      <Skeleton className="h-20 w-20 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-4 w-48 mt-1" />
      </div>
    </div>
  );
}

function ItemsGridSkeleton() {
  return (
    <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
         <Card key={i}>
          <CardContent className="p-4 space-y-3">
              <div className="flex justify-between">
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-4 w-12" />
              </div>
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-9 w-full" />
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
    if (!search.trim()) return null;
    if (!activeItems) return [];
    
    const searchTerm = search.replace('#', '').trim().toLowerCase();
    if (!searchTerm) return [];

    return activeItems.filter(item => {
      const isItemNumberMatch = String(item.itemNumber) === searchTerm;
      const isTitleMatch = item.title.toLowerCase().includes(searchTerm);
      
      return isItemNumberMatch || isTitleMatch;
    });
  }, [activeItems, search]);

  const nonFeaturedItems = useMemo(() => {
    return activeItems.filter(item => !item.isFeatured);
  }, [activeItems]);


  const userInitial = userProfile?.displayName?.charAt(0).toUpperCase() || '?';

  return (
    <div className="container max-w-4xl mx-auto py-8 px-4">
      <div className="space-y-8">
        {isLoadingProfile ? (
          <ProfileHeaderSkeleton />
        ) : userProfile ? (
          <header className="flex items-start gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={userProfile.avatarUrl} alt={userProfile.displayName} />
              <AvatarFallback>{userInitial}</AvatarFallback>
            </Avatar>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold">{userProfile.displayName}</h1>
              <p className="text-muted-foreground">@{userProfile.username}</p>
              {userProfile.bio && <p className="text-sm max-w-md">{userProfile.bio}</p>}
               <p className="text-xs text-muted-foreground pt-1 flex items-center gap-2">
                <Hand size={14} /> Handpicked products • Ask seller for item number
              </p>
            </div>
          </header>
        ) : (
          <div className="text-center py-12">
            <p className="text-lg font-semibold text-destructive">{error || 'This user does not exist.'}</p>
          </div>
        )}
        
        {userProfile && (
          <>
            <div className="space-y-2 text-center">
                <p className="font-medium">Looking for a product?</p>
                <p className="text-sm text-muted-foreground">Enter the item number given by the seller 👇</p>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by item number (e.g. 10) or product name"
                className="w-full pl-10 text-base sm:text-lg py-6"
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
                      <div className="text-center py-12 bg-muted/50 rounded-lg">
                          <p className="font-semibold">Item not found</p>
                          <p className="text-sm text-muted-foreground mt-1">Please check the item number with the seller.</p>
                      </div>
                  )}
              </div>
            ) : (
              // Display featured and regular items when not searching
              <div className="space-y-8">
                {featuredItems.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-xl font-bold flex items-center gap-2"><Star className="text-yellow-500 fill-yellow-500" /> Featured Items</h2>
                    <div className="flex flex-col gap-2">
                      {featuredItems.map(item => <FeaturedItemButton key={item.id} item={item} />)}
                    </div>
                  </div>
                )}

                {nonFeaturedItems.length > 0 && (
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold">All Items</h2>
                         <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                            {nonFeaturedItems.map(item => <ItemCard key={item.id} item={item} />)}
                        </div>
                    </div>
                )}

                {!isLoadingItems && activeItems.length === 0 && (
                   <div className="text-center py-16 bg-muted/50 rounded-lg">
                      <MessageCircleQuestion className="mx-auto h-12 w-12 text-muted-foreground" />
                      <p className="mt-4 font-semibold">No items available yet</p>
                      <p className="text-sm text-muted-foreground mt-1">Ask the seller for an item number and check back soon 👀</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
