'use client';

import { useState, useEffect } from 'react';
import { notFound, useParams } from 'next/navigation';
import { useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';
import {
  collection,
  query,
  where,
  getDocs,
  limit,
} from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ItemSearch from '@/components/public/item-search';
import FeaturedItems from '@/components/public/featured-items';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import type { UserProfile } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Item } from '@/lib/types';

export default function UserPublicPage() {
  const params = useParams();
  const username = params.username as string;
  const firestore = useFirestore();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserAndItems = async () => {
      if (!firestore || !username) return;

      setLoading(true);
      const usersRef = collection(firestore, 'users');
      const q = query(usersRef, where('username', '==', username), limit(1));
      
      try {
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          setUser(null);
          setItems([]);
        } else {
          const userDoc = querySnapshot.docs[0];
          const userData = { id: userDoc.id, ...userDoc.data() } as UserProfile;
          setUser(userData);

          const itemsRef = collection(
            firestore,
            `users/${userDoc.id}/products`
          );
          const itemsQuery = query(itemsRef, where('isActive', '==', true));
          const itemsSnapshot = await getDocs(itemsQuery);
          const itemsData = itemsSnapshot.docs.map(
            (doc) => ({ id: doc.id, ...doc.data() } as Item)
          );
          setItems(itemsData);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
        setUser(null);
        setItems([]);
        // This is a read operation, so we don't have request data,
        // but we can still provide the path and operation type.
        const permissionError = new FirestorePermissionError({
            path: usersRef.path,
            operation: 'list' 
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
        <div className="relative flex flex-col items-center min-h-screen p-4 md:p-8">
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
    <div className="relative flex flex-col items-center min-h-screen p-4 md:p-8">
      <main className="w-full max-w-2xl mx-auto flex-1 flex flex-col items-center pt-16">
        <header className="flex flex-col items-center text-center mb-8">
          <Avatar className="w-24 h-24 mb-4 border-4 border-card shadow-md">
            <AvatarImage src={user.avatarUrl} alt={user.username} />
            <AvatarFallback>
              {user.username.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <h1 className="text-2xl font-bold font-headline">@{user.username}</h1>
        </header>

        <div className="w-full p-4 md:p-6 rounded-lg bg-card shadow-sm">
          <ItemSearch items={items} />
        </div>

        <FeaturedItems items={items} />
      </main>
      {user.planId === 'free' && (
        <div className="fixed bottom-4 right-4">
          <Link href="/" target="_blank" rel="noopener noreferrer">
            <div className="flex items-center gap-2 bg-card/80 backdrop-blur-sm px-3 py-2 rounded-lg shadow-sm border text-sm text-muted-foreground">
              Powered by <Logo className="h-4" />
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}
