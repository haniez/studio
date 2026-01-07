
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
import { Loader2, Check, AlertCircle, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { updateProfile } from 'firebase/auth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import Link from 'next/link';

// --- Constants & Validation ---
const USERNAME_REGEX = /^[a-z0-9-]{3,20}$/;
const BIO_MAX_LENGTH = 160;
const DISPLAY_NAME_MAX_LENGTH = 50;
const VALID_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

const UsernameStatus = {
  CHECKING: 'checking',
  AVAILABLE: 'available',
  UNAVAILABLE: 'unavailable',
  INVALID: 'invalid',
  IDLE: 'idle',
  SAME: 'same',
};

const ImagePreviewStatus = {
  LOADING: 'loading',
  INVALID: 'invalid',
  SUCCESS: 'success',
  EMPTY: 'empty',
}

// --- Helper Components ---
function UsernameFeedback({ status, username }: { status: string; username: string }) {
  if (status === UsernameStatus.IDLE || status === UsernameStatus.SAME || !username) return <div className="h-5" />;

  switch (status) {
    case UsernameStatus.CHECKING:
      return <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Checking...</p>;
    case UsernameStatus.AVAILABLE:
      return <p className="text-sm text-green-600 flex items-center gap-2"><Check className="h-4 w-4" /> Username is available</p>;
    case UsernameStatus.UNAVAILABLE:
      return <p className="text-sm text-destructive flex items-center gap-2"><AlertCircle className="h-4 w-4" /> This username is already taken</p>;
    case UsernameStatus.INVALID:
      return <p className="text-sm text-destructive flex items-center gap-2"><AlertCircle className="h-4 w-4" /> Usernames must be 3-20 characters, lowercase, with no spaces.</p>;
    default:
      return <div className="h-5" />;
  }
}

function ImagePreview({ url, status }: { url: string; status: string; }) {
    if (status === ImagePreviewStatus.EMPTY) return null;

    return (
        <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Preview (Public Profile)</p>
            {status === ImagePreviewStatus.LOADING && <p className="text-sm text-muted-foreground">Loading image preview...</p>}
            {status === ImagePreviewStatus.INVALID && <p className="text-sm text-destructive">This link doesn’t point to an image.</p>}
            {status === ImagePreviewStatus.SUCCESS && (
                 <div className="flex items-center gap-4">
                    <Avatar className="h-16 w-16">
                        <AvatarImage src={url} alt="Avatar Preview" />
                        <AvatarFallback><Loader2 className="h-6 w-6 animate-spin" /></AvatarFallback>
                    </Avatar>
                     <p className="text-sm text-green-600">Image loaded successfully</p>
                </div>
            )}
        </div>
    );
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
  const [usernameStatus, setUsernameStatus] = useState(UsernameStatus.IDLE);
  const [imagePreviewStatus, setImagePreviewStatus] = useState(ImagePreviewStatus.EMPTY);
  const debouncedUsername = useDebounce(username, 500);
  const debouncedAvatarUrl = useDebounce(avatarUrl, 700);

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
  
  // Validate image URL and show preview
  const checkImage = (url: string) => {
    if (!url) {
      setImagePreviewStatus(ImagePreviewStatus.EMPTY);
      return;
    }

    const isValidExtension = VALID_IMAGE_EXTENSIONS.some(ext => url.toLowerCase().endsWith(ext));
    if (!isValidExtension) {
      setImagePreviewStatus(ImagePreviewStatus.INVALID);
      return;
    }
    
    setImagePreviewStatus(ImagePreviewStatus.LOADING);
    const img = new Image();
    img.src = url;
    img.onload = () => setImagePreviewStatus(ImagePreviewStatus.SUCCESS);
    img.onerror = () => setImagePreviewStatus(ImagePreviewStatus.INVALID);
  };
  
  useEffect(() => {
    checkImage(debouncedAvatarUrl);
  }, [debouncedAvatarUrl]);


  const handleSave = async () => {
    if (!user || !userProfile || !isDirty) return;

    const isUsernameChanged = username !== userProfile.username;
    if (!username) {
        toast({ variant: 'destructive', title: 'Please fix the highlighted fields before saving', description: 'Username cannot be empty.' });
        return;
    }
    if (isUsernameChanged && usernameStatus !== UsernameStatus.AVAILABLE) {
      toast({ variant: 'destructive', title: 'Please fix the highlighted fields before saving', description: 'Please choose an available and valid username.' });
      return;
    }
    if (avatarUrl && imagePreviewStatus === ImagePreviewStatus.INVALID) {
      toast({ variant: 'destructive', title: 'Please enter a valid image link', description: 'Image link must end with .jpg, .png, or .webp' });
      return;
    }


    setIsSaving(true);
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

      if (Object.keys(authProfileUpdates).length > 0 && user) {
        await updateProfile(user, authProfileUpdates);
      }
      
      toast({ title: 'Profile updated successfully' });

    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast({ variant: 'destructive', title: 'An unexpected error occurred.', description: error.message });
    } finally {
      setIsSaving(false);
    }
  };

  if (isUserLoading || !userProfile) {
    return (
      <div className="max-w-2xl mx-auto p-4 sm:p-0">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  
  const canSave = isDirty && !isSaving && (usernameStatus === UsernameStatus.AVAILABLE || usernameStatus === UsernameStatus.SAME);
  const bioLength = bio.length;
  const isNearBioLimit = bioLength > BIO_MAX_LENGTH - 20;

  return (
    <div className="max-w-2xl mx-auto pb-8">
        <Card className="overflow-hidden">
            <CardHeader>
                <CardTitle>Public Profile Settings</CardTitle>
                <CardDescription>This information will be visible on your public profile.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8 p-4 sm:p-6">

                {/* --- Profile Information Section --- */}
                <div className="space-y-4">
                    <Label htmlFor="avatarUrl">Profile Image</Label>
                    <p className="text-sm text-muted-foreground">Paste a direct image link (JPG, PNG, or WEBP).</p>
                    <Input
                        id="avatarUrl"
                        type="url"
                        placeholder="https://example.com/my-profile-photo.jpg"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        className={cn(imagePreviewStatus === ImagePreviewStatus.INVALID && 'border-destructive focus-visible:ring-destructive')}
                    />
                     <div className="text-sm text-muted-foreground bg-secondary/50 p-3 rounded-md border space-y-3">
                      <p className="font-semibold">How to add your image:</p>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Upload your image to an image hosting site</li>
                        <li>Copy the direct image link</li>
                        <li>Paste the link above</li>
                      </ol>
                       <div className="flex flex-wrap gap-2 pt-1">
                         <Button size="sm" variant="outline" asChild>
                            <a href="https://postimages.org" target="_blank" rel="noopener noreferrer">Postimages <ExternalLink className="ml-1.5 h-3 w-3" /></a>
                         </Button>
                          <Button size="sm" variant="outline" asChild>
                            <a href="https://imgbb.com" target="_blank" rel="noopener noreferrer">ImgBB <ExternalLink className="ml-1.5 h-3 w-3" /></a>
                         </Button>
                         <Button size="sm" variant="outline" asChild>
                            <a href="https://catbox.moe" target="_blank" rel="noopener noreferrer">Catbox <ExternalLink className="ml-1.5 h-3 w-3" /></a>
                         </Button>
                       </div>
                    </div>
                     <ImagePreview url={debouncedAvatarUrl} status={imagePreviewStatus} />
                </div>
                
                <Separator />
                
                <div className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="displayName">Display Name</Label>
                        <p className="text-sm text-muted-foreground">This name will be shown on your public profile.</p>
                        <Input
                            id="displayName"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            maxLength={DISPLAY_NAME_MAX_LENGTH}
                            placeholder="Your name or brand"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="bio">Bio</Label>
                         <p className="text-sm text-muted-foreground">Tell people who you are in one short sentence.</p>
                        <Textarea
                            id="bio"
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            maxLength={BIO_MAX_LENGTH}
                            placeholder="Prompt engineer • Sharing AI tools & workflows 🚀"
                        />
                        <div className="text-sm text-muted-foreground flex justify-between">
                            {isNearBioLimit ? <span className="text-yellow-600">You’re almost at the character limit.</span> : <span />}
                            <span>{bioLength} / {BIO_MAX_LENGTH} characters</span>
                        </div>
                    </div>
                </div>

                <Separator />
                
                {/* --- Username Section --- */}
                <div className="space-y-2">
                     <Label htmlFor="username">Public Username</Label>
                     <p className="text-sm text-muted-foreground">This will be part of your public profile link.</p>
                     <div className="flex items-center gap-2 rounded-md border border-input has-[:disabled]:opacity-50 has-[:disabled]:cursor-not-allowed has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 pl-3">
                        <span className="text-muted-foreground text-sm">
                            linkitem.com/
                        </span>
                        <Input
                            id="username"
                            className="flex-1 border-0 h-9 px-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                            value={username}
                            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                            autoComplete="off"
                            placeholder="yourname"
                        />
                    </div>
                     <UsernameFeedback status={usernameStatus} username={debouncedUsername} />
                </div>
            </CardContent>
        </Card>
         <Button onClick={handleSave} disabled={!canSave} className="w-full mt-6" size="lg">
            {isSaving ? <><Loader2 className="animate-spin mr-2" /> Saving...</> : 'Save Profile'}
        </Button>
    </div>
  );
}
