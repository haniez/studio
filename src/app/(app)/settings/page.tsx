
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase/auth/use-user';
import { useDebounce } from '@/hooks/use-debounce';
import { doc, getDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/firebase/client';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { updateProfile } from 'firebase/auth';

const USERNAME_REGEX = /^[a-z0-9-]{3,20}$/;

const UsernameStatus = {
  CHECKING: 'checking',
  AVAILABLE: 'available',
  UNAVAILABLE: 'unavailable',
  INVALID: 'invalid',
  IDLE: 'idle',
  SAME: 'same',
};

function UsernameFeedback({ status, username }: { status: string, username: string }) {
  if (!username || status === UsernameStatus.IDLE || status === UsernameStatus.SAME) return null;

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

export default function SettingsPage() {
  const { user, userProfile, isUserLoading } = useUser();
  const { toast } = useToast();

  const [username, setUsername] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState(UsernameStatus.IDLE);
  
  const debouncedUsername = useDebounce(username, 500);

  useEffect(() => {
    if (userProfile?.username) {
      setUsername(userProfile.username);
    }
  }, [userProfile]);

  const checkUsername = useCallback(async (uname: string) => {
    if (!uname || !userProfile) {
      setUsernameStatus(UsernameStatus.IDLE);
      return;
    }
    if (uname === userProfile.username) {
      setUsernameStatus(UsernameStatus.SAME);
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
  }, [userProfile]);

  useEffect(() => {
    checkUsername(debouncedUsername);
  }, [debouncedUsername, checkUsername]);
  
  const handleSave = async () => {
    if (!user || !userProfile || !username || username === userProfile.username) {
      return;
    }
    if (usernameStatus !== UsernameStatus.AVAILABLE) {
      toast({ variant: 'destructive', title: 'Please choose an available and valid username.' });
      return;
    }

    setIsSaving(true);
    try {
      const batch = writeBatch(db);
      const finalUsername = username.toLowerCase();

      // 1. Delete old username doc
      const oldUsernameRef = doc(db, 'usernames', userProfile.username);
      batch.delete(oldUsernameRef);

      // 2. Create new username doc
      const newUsernameRef = doc(db, 'usernames', finalUsername);
      batch.set(newUsernameRef, { uid: user.uid });
      
      // 3. Update user profile doc
      const userRef = doc(db, 'users', user.uid);
      batch.update(userRef, { username: finalUsername, displayName: finalUsername });

      await batch.commit();

      // 4. Update auth profile
      if (user) {
        await updateProfile(user, { displayName: finalUsername });
      }
      
      toast({ title: 'Username updated!', description: `Your public link is now /${finalUsername}` });
    } catch (error) {
        console.error("Error updating username:", error);
        toast({ variant: 'destructive', title: 'Error updating username', description: 'Please try again later.' });
    } finally {
        setIsSaving(false);
    }

  };

  if (isUserLoading || !userProfile) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        </div>
        <Skeleton className="h-64 w-full max-w-2xl" />
      </div>
    )
  }
  
  const canSave = usernameStatus === UsernameStatus.AVAILABLE && !isSaving;

  return (
    <div className="space-y-8">
       <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      </div>
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Public username</CardTitle>
          <CardDescription>
            This is your public store link. You can change it once every 30 days.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 max-w-sm">
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              autoComplete="off"
            />
             <UsernameFeedback status={usernameStatus} username={debouncedUsername} />
          </div>
        </CardContent>
        <CardFooter className="border-t px-6 py-4">
          <Button onClick={handleSave} disabled={!canSave}>
            {isSaving ? <Loader2 className="animate-spin" /> : 'Save changes'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
