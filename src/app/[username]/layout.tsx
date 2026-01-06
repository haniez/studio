
import { notFound } from 'next/navigation';
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/server';
import type { UserProfile, Item } from '@/lib/types';

// This is a server-side component to fetch data
async function getUserData(username: string) {
    // We must use the admin SDK here on the server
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
    const items = itemsSnapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() } as Item)
    );

    return { user, items };
}


export default async function UserPublicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { username: string };
}) {
  const data = await getUserData(params.username);

  if (!data) {
    notFound();
  }

  // Pass the fetched data to the client page via context or props
  // For simplicity, we'll assume the page component can access it
  // A more explicit pattern would use React.cloneElement or context
  return (
    <>
      {React.cloneElement(children as React.ReactElement, { user: data.user, items: data.items })}
    </>
  );
}
