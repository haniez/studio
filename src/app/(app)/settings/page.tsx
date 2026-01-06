
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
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
import { db, storage } from '@/firebase/client';
import { Loader2, Copy, Check, UploadCloud } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { updateProfile } from 'firebase/auth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { firebaseConfig } from '@/firebase/config';

// --- Constants ---
const USERNAME_REGEX = /^[a-z0-9-]{3,20}$/;
const BIO_MAX_LENGTH = 120;

const UsernameStatus = {
  CHECKING: 'checking',
  AVAILABLE: 'available',
  UNAVAILABLE: 'unavailable',
  INVALID: 'invalid',
  IDLE: 'idle',
  SAME: 'same',
};


// --- Helper Components ---

function UsernameFeedback({ status, username }: { status: string, username: string }) {
  if (!username || status === UsernameStatus.IDLE || status === UsernameStatus.SAME) return null;

  switch (status) {
    case UsernameStatus.CHECKING:
      return <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Checking availability...</p>;
    case UsernameStatus.AVAILABLE:
      return <p className="text-sm text-green-600 flex items-center gap-2"><Check className="h-4 w-4" /> @{username} is available!</p>;
    case UsernameStatus.UNAVAILABLE:
      return <p className="text-sm text-destructive">@{username} is already taken.</p>;
    case UsernameStatus.INVALID:
      return <p className="text-sm text-destructive">Usernames must be 3-20 characters, lowercase, with no spaces.</p>;
    default:
      return null;
  }
}

function PublicPreviewCard({ username, bio, avatarUrl }: { username: string; bio: string; avatarUrl: string }) {
  const { toast } = useToast();
  const [publicUrl, setPublicUrl] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined' && username) {
      const origin = window.location.origin;
      const fullUrl = `${origin}/${username}`;
      setPublicUrl(fullUrl);
    }
  }, [username]);

  const copyToClipboard = () => {
    if (publicUrl) {
      navigator.clipboard.writeText(publicUrl);
      toast({ title: 'Copied to clipboard!' });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Public Preview</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border bg-background p-4 flex flex-col items-center text-center space-y-3">
          <Avatar className="h-16 w-16">
            <AvatarImage src={avatarUrl} alt={`@${username}`} />
            <AvatarFallback>{username?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
          </Avatar>
          <div className='min-w-0'>
            <p className="font-bold truncate">@{username}</p>
            <p className="text-sm text-muted-foreground break-words">{bio || 'Your bio will appear here.'}</p>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-md border bg-muted px-3 py-2">
            <p className="text-sm font-medium text-muted-foreground truncate">{publicUrl.replace('https://', '')}</p>
            <Button variant="ghost" size="icon" onClick={copyToClipboard} className='shrink-0'>
              <Copy className="h-4 w-4" />
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}


// --- Main Component ---

export default function SettingsPage() {
  const { user, userProfile, isUserLoading } = useUser();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  
  // Form state
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState('');
  
  const [usernameStatus, setUsernameStatus] = useState(UsernameStatus.IDLE);
  const debouncedUsername = useDebounce(username, 500);

  // Populate form when user data loads
  useEffect(() => {
    if (userProfile) {
      setUsername(userProfile.username || '');
      setBio(userProfile.bio || '');
      setAvatarPreviewUrl(userProfile.avatarUrl || '');
    }
  }, [userProfile]);

  const isDirty = useMemo(() => {
    if (!userProfile) return false;
    return (
      username !== userProfile.username ||
      bio !== (userProfile.bio || '') ||
      avatarFile !== null
    );
  }, [username, bio, avatarFile, userProfile]);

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

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Basic validation
      if (file.size > 2 * 1024 * 1024) { // 2MB
        toast({ variant: 'destructive', title: 'Image too large', description: 'Please select an image smaller than 2MB.' });
        return;
      }
      if (!['image/jpeg', 'image/png'].includes(file.type)) {
        toast({ variant: 'destructive', title: 'Invalid file type', description: 'Please select a JPG or PNG image.' });
        return;
      }
      setAvatarFile(file);
      setAvatarPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    if (!user || !userProfile || !isDirty) return;

    const isUsernameChanged = username !== userProfile.username;
    if (isUsernameChanged && usernameStatus !== UsernameStatus.AVAILABLE) {
      toast({ variant: 'destructive', title: 'Please choose an available and valid username.' });
      return;
    }

    setIsSaving(true);
    try {
      const batch = writeBatch(db);
      const userRef = doc(db, 'users', user.uid);
      const updateData: { [key: string]: any } = {};
      let authProfileUpdates: { displayName?: string; photoURL?: string } = {};

      // 1. Handle Avatar Upload
      if (avatarFile) {
        const storageRef = ref(storage, `avatars/${user.uid}/${avatarFile.name}`);
        const snapshot = await uploadBytes(storageRef, avatarFile);
        const downloadURL = await getDownloadURL(snapshot.ref);
        updateData.avatarUrl = downloadURL;
        authProfileUpdates.photoURL = downloadURL;
      }

      // 2. Handle Username Change
      if (isUsernameChanged) {
        const finalUsername = username.toLowerCase();
        // Delete old username doc
        const oldUsernameRef = doc(db, 'usernames', userProfile.username);
        batch.delete(oldUsernameRef);
        // Create new username doc
        const newUsernameRef = doc(db, 'usernames', finalUsername);
        batch.set(newUsernameRef, { uid: user.uid });
        
        updateData.username = finalUsername;
        updateData.displayName = finalUsername; // Also update display name
        authProfileUpdates.displayName = finalUsername;
      }

      // 3. Handle Bio change
      if (bio !== (userProfile.bio || '')) {
        updateData.bio = bio;
      }

      // 4. Update user profile doc
      if (Object.keys(updateData).length > 0) {
        batch.update(userRef, updateData);
      }

      // 5. Commit Firestore batch
      await batch.commit();

      // 6. Update Auth profile
      if (Object.keys(authProfileUpdates).length > 0 && auth.currentUser) {
        await updateProfile(auth.currentUser, authProfileUpdates);
      }

      toast({ title: 'Success!', description: 'Your profile has been updated.' });
      setAvatarFile(null); // Reset file state after successful upload
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast({
        variant: 'destructive',
        title: 'Error updating profile',
        description: error.message || 'Please try again later.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isUserLoading || !userProfile) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const canSave = isDirty && !isSaving && (usernameStatus === UsernameStatus.AVAILABLE || usernameStatus === UsernameStatus.SAME);
  
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your public storefront identity.</p>
      </div>
      
      <PublicPreviewCard username={username} bio={bio} avatarUrl={avatarPreviewUrl} />

      <Card>
        <CardHeader>
          <CardTitle>Public Username</CardTitle>
          <CardDescription>This is your public store link.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 max-w-sm">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">@</span>
              <Input
                id="username"
                className="pl-7"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                autoComplete="off"
              />
            </div>
            <UsernameFeedback status={usernameStatus} username={debouncedUsername} />
            <p className="text-xs text-muted-foreground pt-1">You can change your username once every 30 days.</p>
          </div>
        </CardContent>
      </Card>
      
      <Card>
          <CardHeader>
              <CardTitle>Profile Image</CardTitle>
              <CardDescription>This image appears on your public page. Use a square 1:1 image. Max 2MB.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-6">
              <Avatar className="h-20 w-20">
                  <AvatarImage src={avatarPreviewUrl} alt="Profile avatar" />
                  <AvatarFallback>{username.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <Button asChild variant="outline">
                  <label htmlFor="avatar-upload" className="cursor-pointer">
                      <UploadCloud className="mr-2 h-4 w-4" />
                      Upload image
                      <input id="avatar-upload" type="file" className="sr-only" accept="image/png, image/jpeg" onChange={handleAvatarChange} />
                  </label>
              </Button>
          </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bio</CardTitle>
          <CardDescription>A short description about your reviews or products.</CardDescription>
        </CardHeader>
        <CardContent>
           <div className="grid gap-2">
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={BIO_MAX_LENGTH}
              placeholder="Your short and snappy bio..."
            />
            <p className="text-sm text-muted-foreground text-right">{bio.length} / {BIO_MAX_LENGTH}</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
          <Button onClick={handleSave} disabled={!canSave}>
            {isSaving ? <Loader2 className="animate-spin" /> : 'Save changes'}
          </Button>
      </div>

    </div>
  );
}

    