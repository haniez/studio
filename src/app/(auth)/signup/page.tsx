'use client';

import Link from "next/link"
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Logo } from "@/components/logo"
import { GoogleAuthProvider, signInWithPopup, updateProfile, User } from "firebase/auth";
import { useState, useEffect, useCallback } from "react";
import { doc, getDoc, writeBatch } from "firebase/firestore";
import { auth, db } from '@/firebase/client';
import { createUserWithEmailAndPassword } from "firebase/auth";
import { useDebounce } from "@/hooks/use-debounce";
import { Loader2 } from "lucide-react";

// --- Username Validation ---
const USERNAME_REGEX = /^[a-z0-9-]{3,20}$/;

const UsernameStatus = {
  CHECKING: 'checking',
  AVAILABLE: 'available',
  UNAVAILABLE: 'unavailable',
  INVALID: 'invalid',
  EMPTY: 'empty',
};

function UsernameFeedback({ status, username }: { status: string, username: string }) {
  if (!username) return null;

  switch (status) {
    case UsernameStatus.CHECKING:
      return <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Checking...</p>;
    case UsernameStatus.AVAILABLE:
      return <p className="text-sm text-green-600">@{username} is available!</p>;
    case UsernameStatus.UNAVAILABLE:
      return <p className="text-sm text-destructive">@{username} is already taken.</p>;
    case UsernameStatus.INVALID:
      return <p className="text-sm text-destructive">Usernames must be 3-20 characters and can only contain lowercase letters, numbers, and dashes.</p>;
    default:
      return null;
  }
}

// --- Main Signup Component ---
export default function SignupPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [usernameStatus, setUsernameStatus] = useState(UsernameStatus.EMPTY);
  const debouncedUsername = useDebounce(username, 500);

  // Check username availability against Firestore
  const checkUsername = useCallback(async (uname: string) => {
    if (!uname) {
      setUsernameStatus(UsernameStatus.EMPTY);
      return;
    }
    if (!USERNAME_REGEX.test(uname)) {
      setUsernameStatus(UsernameStatus.INVALID);
      return;
    }

    setUsernameStatus(UsernameStatus.CHECKING);
    const usernameRef = doc(db, 'usernames', uname);
    const docSnap = await getDoc(usernameRef);
    setUsernameStatus(docSnap.exists() ? UsernameStatus.UNAVAILABLE : UsernameStatus.AVAILABLE);
  }, []);

  useEffect(() => {
    checkUsername(debouncedUsername);
  }, [debouncedUsername, checkUsername]);


  const createUserData = async (user: User, uname: string, isGoogleSignIn: boolean = false) => {
    const batch = writeBatch(db);
    const finalUsername = uname.toLowerCase();

    // 1. User profile document
    const userRef = doc(db, "users", user.uid);
    const displayName = isGoogleSignIn ? user.displayName : finalUsername;
    const userProfileData = {
      id: user.uid,
      username: finalUsername,
      email: user.email,
      displayName: displayName,
      planId: 'free',
      stripeCustomerId: ''
    };
    batch.set(userRef, userProfileData, { merge: true });

    // 2. Username lookup document
    const usernameRef = doc(db, "usernames", finalUsername);
    batch.set(usernameRef, { uid: user.uid });

    // Commit the batch
    await batch.commit();

    // Update auth profile display name if it's an email sign up
    if (!isGoogleSignIn && auth.currentUser) {
       await updateProfile(auth.currentUser, { displayName: finalUsername });
    }
  };

  const handleSignUp = async () => {
    if (usernameStatus !== UsernameStatus.AVAILABLE) {
      alert('Please choose an available username.');
      return;
    }
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      if (userCredential?.user) {
        await createUserData(userCredential.user, username);
      }
    } catch (error) {
      console.error("Sign up error", error);
      alert('Could not create account. Check console for details.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
     setIsLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      if (user) {
        // For Google Sign-Up, we need a username. We'll derive it from the email.
        const googleUsername = user.email ? user.email.split('@')[0].replace(/[^a-z0-9-]/g, '').toLowerCase() : 'user' + Date.now();
        
        // We must check if this generated username is available.
        const usernameRef = doc(db, 'usernames', googleUsername);
        const usernameSnap = await getDoc(usernameRef);
        
        let finalUsername = googleUsername;
        if (usernameSnap.exists()) {
           // If it exists, append a short random string to make it unique.
           finalUsername = `${googleUsername}${Math.random().toString(36).substring(2, 6)}`;
        }
        
        await createUserData(user, finalUsername, true);
      }
    } catch (error) {
      console.error("Google sign-up error", error);
      alert('Could not sign up with Google. Check console for details.');
    } finally {
        setIsLoading(false);
    }
  };
  
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      if (user) {
        router.push('/dashboard');
      }
    });
    return () => unsubscribe();
  }, [router]);

  const isSignupDisabled = usernameStatus !== UsernameStatus.AVAILABLE || !email || !password || isLoading;

  return (
    <div className="flex items-center justify-center min-h-screen">
      <Card className="mx-auto max-w-sm w-full">
        <CardHeader className="space-y-4">
          <Link href="/" className="flex justify-center">
             <Logo className="h-7" />
          </Link>
          <CardTitle className="text-2xl text-center">Create an account</CardTitle>
          <CardDescription className="text-center">
            Claim your username to get started.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input 
                id="username" 
                placeholder="acme" 
                required 
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                autoComplete="off"
              />
              <UsernameFeedback status={usernameStatus} username={debouncedUsername} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" onClick={handleSignUp} disabled={isSignupDisabled}>
              {isLoading ? <Loader2 className="animate-spin"/> : 'Create an account'}
            </Button>
             <Button variant="outline" className="w-full" onClick={handleGoogleSignUp} disabled={isLoading}>
              {isLoading ? <Loader2 className="animate-spin"/> : 'Sign up with Google'}
            </Button>
          </div>
          <div className="mt-4 text-center text-sm">
            Already have an account?{" "}
            <Link href="/login" className="underline">
              Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
