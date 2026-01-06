
import { notFound } from 'next/navigation';
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/server';
import type { UserProfile, Item } from '@/lib/types';
import PublicPageClient from '@/components/public/public-page-client';

async function getUserData(username: string) {
    const { firestore } = initializeFirebase();

    const usernameRef = doc(firestore, 'usernames', username.toLowerCase());
    const usernameSnap = await getDoc(usernameRef);

    if (!usernameSnap.exists()) {
        return null;
    }

    const { uid } = usernameSnap.data() as { uid: string };
    const userRef = doc(firestore, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
        return null;
    }
    
    const user = { id: userSnap.id, ...userSnap.data() } as UserProfile;

    const itemsRef = collection(firestore, `users/${uid}/products`);
    const itemsQuery = query(itemsRef, where('isActive', '==', true));
    const itemsSnapshot = await getDocs(itemsQuery);
    
    const items = itemsSnapshot.docs.map(doc => {
        const data = doc.data();
        // Ensure all fields are serializable
        return {
            id: doc.id,
            sellerId: data.sellerId,
            itemNumber: data.itemNumber,
            title: data.title,
            finalUrl: data.finalUrl,
            platform: data.platform,
            isActive: data.isActive,
            isFeatured: data.isFeatured,
            imageUrl: data.imageUrl || null,
            imageHint: data.imageHint || '',
            clickThroughRate: data.clickThroughRate || undefined,
            ctaLabel: data.ctaLabel,
            caption: data.caption || ''
        } as Item;
    });

    return { user, items };
}

// This is now a Server Component that fetches data
export default async function UserPublicPage({ params }: { params: { username: string } }) {
  const data = await getUserData(params.username);

  if (!data) {
    notFound();
  }

  // Pass the fetched data to the Client Component
  return <PublicPageClient user={data.user} items={data.items} />;
}
