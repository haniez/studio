'use client';
import { useMemo } from 'react';
import { User } from 'firebase/auth';
import { useAuth, useFirestore } from '@/firebase';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc } from 'firebase/firestore';


/**
 * A hook that provides the currently authenticated user's profile data.
 *
 * This hook fetches the user's profile from the 'users' collection in Firestore
 * based on the currently authenticated user's UID.
 *
 * @returns An object with the user, userProfile, loading state, and error state.
 */
export function useUser() {
  const auth = useAuth();
  const firestore = useFirestore(); 
  const user = auth.currentUser;

  const userDocRef = useMemo(
    () => (firestore && user ? doc(firestore, `users/${user.uid}`) : null),
    [firestore, user]
  );
  
  const {
    data: userProfile,
    isLoading: isProfileLoading,
    error: profileError,
  } = useDoc(userDocRef);

  const isUserLoading = auth.loading || isProfileLoading || !firestore;

  return {
    user,
    userProfile,
    isUserLoading,
    authError: profileError, // Pass through the error from useDoc
  };
}
