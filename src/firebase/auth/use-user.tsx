'use client';
import { useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc } from 'firebase/firestore';
import { auth, db } from '@/firebase/client';

/**
 * A hook that provides the currently authenticated user's profile data.
 *
 * This hook fetches the user's profile from the 'users' collection in Firestore
 * based on the currently authenticated user's UID.
 *
 * @returns An object with the user, userProfile, loading state, and error state.
 */
export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const userDocRef = useMemo(
    () => (user ? doc(db, `users/${user.uid}`) : null),
    [user]
  );
  
  const {
    data: userProfile,
    isLoading: isProfileLoading,
    error: profileError,
  } = useDoc(userDocRef);

  const isUserLoading = isAuthLoading || (!!user && isProfileLoading);

  return {
    user,
    userProfile,
    isUserLoading,
    authError: profileError,
  };
}
