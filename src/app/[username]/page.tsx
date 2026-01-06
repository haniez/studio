'use client';

import { useState, useEffect } from 'react';
import { notFound, useParams } from 'next/navigation';
import { useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ItemSearch from '@/components/public/item-search';
import FeaturedItems from '@/components/public/featured-items';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import type { UserProfile, Item } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

export default function UserPublicPage() {
  const params = useParams();
  const username = params.username as string;
  const firestore = useFirestore();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserAndItems = async () => {
      if (!firestore || !username) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // Step 1: Look up the username in the /usernames collection to get the UID
        const usernameRef = doc(firestore, 'usernames', username.toLowerCase());
        const usernameSnap = await getDoc(usernameRef);

        if (!usernameSnap.exists()) {
          console.log(`Username '${username}' not found.`);
          setUser(null);
          setItems([]);
          return;
        }

        const { uid } = usernameSnap.data() as { uid: string };

        // Step 2: Use the UID to fetch the user profile from the /users collection
        const userRef = doc(firestore, 'users', uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          console.log(`User profile for UID '${uid}' not found.`);
          setUser(null);
          setItems([]);
          return;
        }
        
        const userData = { id: userSnap.id, ...userSnap.data() } as UserProfile;
        setUser(userData);
        
        // Step 3: Fetch the user's active products
        const itemsRef = collection(firestore, `users/${uid}/products`);
        const itemsQuery = query(itemsRef, where('isActive', '==', true));
        const itemsSnapshot = await getDocs(itemsQuery);
        const itemsData = itemsSnapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as Item)
        );
        setItems(itemsData);

      } catch (error) {
        console.error('Error fetching user data:', error);
        setUser(null);
        setItems([]);
        const permissionError = new FirestorePermissionError({
            path: `usernames/${username}`,
            operation: 'get' 
        });
        errorEmitter.emit('permission-error', permissionError);
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndItems();
  }, [firestore, username]);

   if (loading) {
     return (
        <div className="relative flex flex-col items-center min-h-screen p-4 md:p-8 bg-background">
            <main className="w-full max-w-2xl mx-auto flex-1 flex flex-col items-center pt-16">
                <header className="flex flex-col items-center text-center mb-8">
                    <Skeleton className="w-24 h-24 rounded-full mb-4" />
                    <Skeleton className="h-8 w-32" />
                </header>
                <div className="w-full p-4 md:p-6 rounded-lg bg-card shadow-sm">
                    <Skeleton className="h-10 w-full" />
                </div>
                 <div className="w-full mt-8">
                    <Skeleton className="h-6 w-40 mb-4" />
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Skeleton className="h-28 w-full rounded-lg" />
                        <Skeleton className="h-28 w-full rounded-lg" />
                        <Skeleton className="h-28 w-full rounded-lg" />
                    </div>
                </div>
            </main>
        </div>
     );
   }

  if (!user) {
    notFound();
  }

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
