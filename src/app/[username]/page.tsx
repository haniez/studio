import { notFound } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ItemSearch from '@/components/public/item-search';
import FeaturedItems from '@/components/public/featured-items';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import { initializeFirebase } from '@/firebase/server';
import type { UserProfile } from '@/lib/types';
import type { Item } from '@/lib/types';

type Props = {
  params: { username: string };
};

async function getUserAndItems(username: string) {
  const { firestore } = initializeFirebase();

  const usersRef = firestore.collection('users');
  const q = usersRef.where('username', '==', username).limit(1);
  const querySnapshot = await q.get();

  if (querySnapshot.empty) {
    return { user: null, items: [] };
  }

  const userDoc = querySnapshot.docs[0];
  const user = userDoc.data() as UserProfile;
  user.id = userDoc.id; // Add the document ID to the user object

  const itemsRef = firestore.collection(`users/${userDoc.id}/products`);
  // Only fetch active items for the public page
  const itemsSnapshot = await itemsRef.where('isActive', '==', true).get();
  const items = itemsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Item));

  return { user, items };
}


export default async function UserPublicPage({ params }: Props) {
  const { username } = params;
  const { user, items } = await getUserAndItems(username);

  if (!user) {
    notFound();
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
