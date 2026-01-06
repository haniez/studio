'use client';
import { useMemo } from 'react';
import { User } from 'firebase/auth';
import { useAuth, useFirestore, useMemoFirebase } from '@/firebase';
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

  // This reference is memoized and will only be created when `firestore` and `user` are available.
  // `useMemoFirebase` returns null if the dependencies aren't ready.
  const userDocRef = useMemoFirebase(
    () => (firestore && user ? doc(firestore, `users/${user.uid}`) : null),
    [firestore, user]
  );
  
  const {
    data: userProfile,
    isLoading: isProfileLoading,
    error: authError,
  } = useDoc(userDocRef);

  // The user is loading if the profile is loading OR if the firestore instance isn't ready.
  // The useDoc hook now handles the loading state until a valid doc ref is passed.
  const isUserLoading = isProfileLoading;

  return {
    user,
    userProfile,
    isUserLoading,
    authError,
  };
}
