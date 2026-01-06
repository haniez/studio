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
import { initiateEmailSignUp } from "@/firebase/non-blocking-login";
import { GoogleAuthProvider, signInWithPopup, updateProfile, User } from "firebase/auth";
import { useState, useEffect } from "react";
import { doc, writeBatch } from "firebase/firestore";
import { auth, db } from '@/firebase/client';

export default function SignupPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const createUserData = async (user: User, uname: string, isGoogleSignIn: boolean = false) => {
    const batch = writeBatch(db);

    // 1. User profile document
    const userRef = doc(db, "users", user.uid);
    const displayName = isGoogleSignIn ? user.displayName : uname;
    const userProfileData = {
      id: user.uid,
      username: uname.toLowerCase(),
      email: user.email,
      displayName: displayName,
      planId: 'free',
      stripeCustomerId: ''
    };
    batch.set(userRef, userProfileData, { merge: true });

    // 2. Username lookup document
    const usernameRef = doc(db, "usernames", uname.toLowerCase());
    batch.set(usernameRef, { uid: user.uid });

    // Commit the batch
    await batch.commit();

    // Update auth profile display name if it's an email sign up
    if (!isGoogleSignIn && auth.currentUser) {
       await updateProfile(auth.currentUser, { displayName: uname });
    }
  };

  const handleSignUp = async () => {
    try {
      const userCredential = await initiateEmailSignUp(auth, email, password);
      if (userCredential?.user) {
        await createUserData(userCredential.user, username);
      }
    } catch (error) {
      console.error("Sign up error", error);
    }
  };

  const handleGoogleSignUp = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      if (user) {
        // For Google Sign-Up, we need a username. We'll derive it from the email for now.
        // A better UX would be to prompt the user for a unique username post-signup.
        const googleUsername = user.email ? user.email.split('@')[0] : 'user' + Date.now();
        await createUserData(user, googleUsername, true);
      }
    } catch (error) {
      console.error("Google sign-up error", error);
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

  return (
    <div className="flex items-center justify-center min-h-screen">
      <Card className="mx-auto max-w-sm w-full">
        <CardHeader className="space-y-4">
          <Link href="/" className="flex justify-center">
             <Logo className="h-7" />
          </Link>
          <CardTitle className="text-2xl text-center">Create an account</CardTitle>
          <CardDescription className="text-center">
            Enter your details below to create your LinkItem account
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
                onChange={(e) => setUsername(e.target.value)}
              />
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
            <Button type="submit" className="w-full" onClick={handleSignUp}>
              Create an account
            </Button>
             <Button variant="outline" className="w-full" onClick={handleGoogleSignUp}>
              Sign up with Google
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
