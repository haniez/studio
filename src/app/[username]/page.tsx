'use client';

import { notFound } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ItemSearch from '@/components/public/item-search';
import FeaturedItems from '@/components/public/featured-items';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import { useFirestore } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Item } from '@/lib/types';

type Props = {
  params: { username: string };
};

export default function UserPublicPage({ params }: Props) {
  const firestore = useFirestore();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFoundUser, setNotFoundUser] = useState(false);

  useEffect(() => {
    if (!firestore) return;

    const username = params.username;
    if (!username) return;

    const fetchUserAndItems = async () => {
      setLoading(true);
      const usersRef = collection(firestore, 'users');
      const q = query(usersRef, where('username', '==', username), limit(1));
      
      try {
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          setNotFoundUser(true);
          return;
        }

        const userDoc = querySnapshot.docs[0];
        const userData = { id: userDoc.id, ...userDoc.data() } as UserProfile;
        setUser(userData);

        const itemsRef = collection(firestore, `users/${userDoc.id}/products`);
        const itemsSnapshot = await getDocs(query(itemsRef, where('isActive', '==', true)));
        const itemsData = itemsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Item));
        setItems(itemsData);

      } catch (error) {
        console.error("Error fetching user data:", error);
        setNotFoundUser(true);
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndItems();
  }, [firestore, params.username]);

   if (loading) {
     return (
        <div className="relative flex flex-col items-center min-h-screen p-4 md:p-8">
            <main className="w-full max-w-2xl mx-auto flex-1 flex flex-col items-center pt-16">
                <header className="flex flex-col items-center text-center mb-8">
                    <Skeleton className="w-24 h-24 mb-4 rounded-full" />
                    <Skeleton className="h-8 w-40" />
                </header>
                <Skeleton className="w-full h-48 rounded-lg" />
            </main>
        </div>
     );
   }

  if (notFoundUser) {
    notFound();
  }

  if (!user) {
    return null; // Should be handled by loading and notFound
  }

  return (
    <div className="relative flex flex-col items-center min-h-screen p-4 md:p-8">
      <main className="w-full max-w-2xl mx-auto flex-1 flex flex-col items-center pt-16">
        <header className="flex flex-col items-center text-center mb-8">
          <Avatar className="w-24 h-24 mb-4 border-4 border-card shadow-md">
            <AvatarImage src={user.avatarUrl} alt={user.username} />
            <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <h1 className="text-2xl font-bold font-headline">@{user.username}</h1>
        </header>
        
        <div className="w-full p-4 md:p-6 rounded-lg bg-card shadow-sm">
          <ItemSearch items={items} />
        </div>

        <FeaturedItems user={user} items={items} />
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

declare module '@/components/public/featured-items' {
    export default function FeaturedItems(props: { user: UserProfile, items: Item[] }): JSX.Element;
}

declare module '@/components/public/item-search' {
    export default function ItemSearch(props: { items: Item[] }): JSX.Element;
}
