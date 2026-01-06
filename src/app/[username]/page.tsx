
import { notFound } from 'next/navigation';
import { adminDb } from '@/firebase/server';
import type { UserProfile } from '@/lib/types';
import PublicPageClient from '@/components/public/public-page-client';
import { Item } from '@/lib/types';

async function getUserData(username: string): Promise<{ user: UserProfile, items: Item[] } | null> {
    
    console.log({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKeyExists: !!process.env.FIREBASE_PRIVATE_KEY,
    });
    
    if (!adminDb) {
      console.error("[Server] Firebase Admin is not initialized. Cannot fetch user data. Check server logs for credential errors.");
      return null;
    }

    const usernameRef = adminDb.collection('usernames').doc(username.toLowerCase());
    const usernameSnap = await usernameRef.get();

    if (!usernameSnap.exists) {
        console.log(`[Server] Username document not found for: ${username.toLowerCase()}`);
        return null;
    }

    const { uid } = usernameSnap.data() as { uid: string };
    const userRef = adminDb.collection('users').doc(uid);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
        console.log(`[Server] User profile document not found for UID: ${uid}`);
        return null;
    }
    
    const user = { id: userSnap.id, ...userSnap.data() } as UserProfile;

    const itemsRef = adminDb.collection(`users/${uid}/products`);
    const itemsQuery = itemsRef.where('isActive', '==', true);
    const itemsSnapshot = await itemsQuery.get();
    
    const items = itemsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            sellerId: data.sellerId,
            itemNumber: data.itemNumber,
            title: data.productTitle,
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

// This is a Server Component that fetches data
export default async function UserPublicPage({ params }: { params: { username: string } }) {
  const data = await getUserData(params.username);

  if (!data) {
    notFound();
  }

  // Pass the fetched data to the Client Component
  return <PublicPageClient user={data.user} items={data.items} />;
}
