'use client';
import { useMemo } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { useAuth } from '@/firebase';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc } from 'firebase/firestore';
import { useFirestore } from '../provider';

/**
 * A hook that provides the currently authenticated user.
 *
 * This hook is a wrapper around `onAuthStateChanged` that provides a
 * more React-friendly interface. It returns the user object, a loading
 * state, and an error state.
 *
 * This hook is useful for components that need to know the currently
 * authenticated user, but don't need to perform any actions on the
 * user object.
 *
 * @returns An object with the user, loading state, and error state.
 */
export function useUser() {
  const auth = useAuth();
  const firestore = useFirestore();
  const user = auth.currentUser;

  const userDocRef = useMemo(
    () => (user && firestore ? doc(firestore, `users/${user.uid}`) : undefined),
    [user, firestore]
  );
  const {
    data: userProfile,
    isLoading: isUserLoading,
    error: authError,
  } = useDoc(userDocRef);

  return {
    user,
    userProfile,
    isUserLoading: isUserLoading || !firestore,
    authError,
  };
}
