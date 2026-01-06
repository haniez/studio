

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase/auth/use-user';
import { useDebounce } from '@/hooks/use-debounce';
import { doc, getDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/firebase/client';
import { Loader2, Check, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { updateProfile } from 'firebase/auth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

// --- Constants & Validation ---
const USERNAME_REGEX = /^[a-z0-9-]{3,20}$/;
const BIO_MAX_LENGTH = 160;
const DISPLAY_NAME_MAX_LENGTH = 50;

const UsernameStatus = {
  CHECKING: 'checking',
  AVAILABLE: 'available',
  UNAVAILABLE: 'unavailable',
  INVALID: 'invalid',
  IDLE: 'idle',
  SAME: 'same',
};

// --- Helper Functions & Components ---
function isUrl(string: string): boolean {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

function UsernameFeedback({ status, username }: { status: string; username: string }) {
  if (!username || status === UsernameStatus.IDLE || status === UsernameStatus.SAME) return null;

  switch (status) {
    case UsernameStatus.CHECKING:
      return <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Checking availability...</p>;
    case UsernameStatus.AVAILABLE:
      return <p className="text-sm text-green-600 flex items-center gap-2"><Check className="h-4 w-4" /> @{username} is available!</p>;
    case UsernameStatus.UNAVAILABLE:
      return <p className="text-sm text-destructive flex items-center gap-2"><AlertCircle className="h-4 w-4" /> @{username} is already taken.</p>;
    case UsernameStatus.INVALID:
      return <p className="text-sm text-destructive flex items-center gap-2"><AlertCircle className="h-4 w-4" /> Usernames must be 3-20 characters, lowercase, with no spaces.</p>;
    default:
      return null;
  }
}

function SaveFeedback({ status, message }: { status: string | null; message: string | null; }) {
  if (!status || !message) return null;

  if (status === 'success') {
    return <p className="text-sm text-green-600 flex items-center gap-2"><Check className="h-4 w-4" /> {message}</p>;
  }

  if (status === 'error') {
    return <p className="text-sm text-destructive flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {message}</p>;
  }
  
  return null;
}

// --- Main Component ---
export default function SettingsPage() {
  const { user, userProfile, isUserLoading } = useUser();
  const { toast } = useToast();

  // Form state
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Async & feedback state
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ status: 'success' | 'error', message: string } | null>(null);
  const [usernameStatus, setUsernameStatus] = useState(UsernameStatus.IDLE);
  const debouncedUsername = useDebounce(username, 500);

  // Populate form when user data loads
  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setUsername(userProfile.username || '');
      setBio(userProfile.bio || '');
      setAvatarUrl(userProfile.avatarUrl || '');
    }
  }, [userProfile]);

  // Check if form has been modified
  const isDirty = useMemo(() => {
    if (!userProfile) return false;
    return (
      displayName !== (userProfile.displayName || '') ||
      username !== (userProfile.username || '') ||
      bio !== (userProfile.bio || '') ||
      avatarUrl !== (userProfile.avatarUrl || '')
    );
  }, [displayName, username, bio, avatarUrl, userProfile]);

  // Validate username availability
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
  
  // Clear save feedback on new changes
  useEffect(() => {
    if (isDirty) {
      setSaveStatus(null);
    }
  }, [isDirty]);


  const handleSave = async () => {
    if (!user || !userProfile || !isDirty) return;

    const isUsernameChanged = username !== userProfile.username;
    if (!username) {
        toast({ variant: 'destructive', title: 'Username cannot be empty.' });
        return;
    }
    if (isUsernameChanged && usernameStatus !== UsernameStatus.AVAILABLE) {
      toast({ variant: 'destructive', title: 'Please choose an available and valid username.' });
      return;
    }

    setIsSaving(true);
    setSaveStatus(null);
    try {
      const batch = writeBatch(db);
      const userRef = doc(db, 'users', user.uid);
      
      const updateData: { [key: string]: any } = {};
      const authProfileUpdates: { displayName?: string; photoURL?: string } = {};

      if (displayName !== (userProfile.displayName || '')) {
        updateData.displayName = displayName;
        authProfileUpdates.displayName = displayName;
      }
      if (bio !== (userProfile.bio || '')) {
        updateData.bio = bio;
      }
      if (avatarUrl !== (userProfile.avatarUrl || '')) {
        updateData.avatarUrl = avatarUrl;
        authProfileUpdates.photoURL = avatarUrl;
      }

      if (isUsernameChanged) {
        const finalUsername = username.toLowerCase();
        const oldUsernameRef = doc(db, 'usernames', userProfile.username);
        batch.delete(oldUsernameRef);
        const newUsernameRef = doc(db, 'usernames', finalUsername);
        batch.set(newUsernameRef, { uid: user.uid });
        updateData.username = finalUsername;
        if (!authProfileUpdates.displayName) {
          authProfileUpdates.displayName = finalUsername;
          updateData.displayName = finalUsername;
        }
      }

      if (Object.keys(updateData).length > 0) {
        batch.update(userRef, updateData);
      }

      await batch.commit();

      if (Object.keys(authProfileUpdates).length > 0 && db.app.options.auth?.currentUser) {
        await updateProfile(db.app.options.auth.currentUser, authProfileUpdates);
      }
      
      setSaveStatus({ status: 'success', message: 'Settings saved successfully!' });

    } catch (error: any) {
      console.error("Error updating profile:", error);
      setSaveStatus({ status: 'error', message: error.message || 'An unexpected error occurred.' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isUserLoading || !userProfile) {
    return (
      <div className="max-w-2xl mx-auto p-4 md:p-0">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  
  const isValidAvatarUrl = isUrl(avatarUrl);
  const canSave = isDirty && !isSaving && (usernameStatus === UsernameStatus.AVAILABLE || usernameStatus === UsernameStatus.SAME);

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-0">
        <Card>
            <CardHeader>
                <CardTitle>Public Profile Settings</CardTitle>
                <CardDescription>This information will be displayed on your public page.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">

                {/* --- Profile Information Section --- */}
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="avatarUrl">Profile Image URL</Label>
                        <Input
                            id="avatarUrl"
                            type="url"
                            placeholder="https://your-image-url.com/image.png"
                            value={avatarUrl}
                            onChange={(e) => setAvatarUrl(e.target.value)}
                        />
                         <div className="text-sm text-muted-foreground bg-secondary/50 p-3 rounded-md border">
                          <p className="font-semibold mb-2">How to upload an image:</p>
                          <ol className="list-decimal list-inside space-y-1">
                            <li>Go to <a href="https://postimages.org" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">postimages.org</a></li>
                            <li>Upload your image</li>
                            <li>Copy the <span className="font-semibold">Direct Link</span></li>
                            <li>Paste it here</li>
                          </ol>
                        </div>
                    </div>

                    {avatarUrl && isValidAvatarUrl && (
                        <div className="flex items-center gap-4">
                             <Avatar className="h-16 w-16">
                                <AvatarImage src={avatarUrl} alt="Avatar Preview" />
                                <AvatarFallback>{displayName?.charAt(0).toUpperCase() || username?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
                            </Avatar>
                            <p className="text-sm text-muted-foreground">This is how your profile image will appear.</p>
                        </div>
                    )}
                </div>
                
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="displayName">Display Name</Label>
                        <Input
                            id="displayName"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            maxLength={DISPLAY_NAME_MAX_LENGTH}
                            placeholder="Your display name"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="bio">Bio</Label>
                        <Textarea
                            id="bio"
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            maxLength={BIO_MAX_LENGTH}
                            placeholder="A short description about you or your products."
                        />
                        <p className="text-sm text-muted-foreground text-right">{bio.length} / {BIO_MAX_LENGTH}</p>
                    </div>
                </div>

                <Separator />
                
                {/* --- Username Section --- */}
                <div className="space-y-4">
                    <div className="space-y-2">
                         <Label htmlFor="username">Public Username</Label>
                         <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground text-sm">
                                linkitem.com/
                            </span>
                            <Input
                                id="username"
                                className="pl-24"
                                value={username}
                                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                                autoComplete="off"
                            />
                        </div>
                         <UsernameFeedback status={usernameStatus} username={debouncedUsername} />
                    </div>
                </div>

                <Separator />
                
                {/* --- Save Section --- */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <Button onClick={handleSave} disabled={!canSave} className="w-full sm:w-auto">
                        {isSaving ? <><Loader2 className="animate-spin mr-2" /> Saving...</> : 'Save changes'}
                    </Button>
                    <div className="h-5">
                       <SaveFeedback status={saveStatus?.status || null} message={saveStatus?.message || null} />
                    </div>
                </div>

            </CardContent>
        </Card>
    </div>
  );
}
