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
  const firestore = useFirestore(); // This will now throw if not ready
  const user = auth.currentUser;

  // This reference is memoized and will only be created when `firestore` and `user` are available.
  const userDocRef = useMemo(
    () => (user ? doc(firestore, `users/${user.uid}`) : null),
    [firestore, user]
  );
  
  const {
    data: userProfile,
    isLoading: isProfileLoading,
    error: profileError,
  } = useDoc(userDocRef);

  // The user is loading if the profile is loading OR if the auth state is still loading.
  const isUserLoading = auth.loading || isProfileLoading;

  return {
    user,
    userProfile,
    isUserLoading,
    authError: profileError, // Pass through the error from useDoc
  };
}
