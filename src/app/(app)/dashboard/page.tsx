'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import RecentItemsList from '@/components/dashboard/recent-items-list';
import { useUser } from '@/firebase/auth/use-user';
import { Button } from '@/components/ui/button';
import { Copy, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState } from 'react';
import { firebaseConfig } from '@/firebase/config';
import HydrationSafe from '@/components/hydration-safe';

function BioLinkCard({ username }: { username: string }) {
  const { toast } = useToast();
  const [publicUrl, setPublicUrl] = useState('');
  const [displayUrl, setDisplayUrl] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined' && username) {
      const origin = window.location.origin;
      const fullUrl = `${origin}/${username}`;
      setPublicUrl(fullUrl);
      
      // For display purposes only, create a clean URL like "project-id.com/username"
      const displayDomain = `${firebaseConfig.projectId}.com`;
      setDisplayUrl(`${displayDomain}/${username}`);
    }
  }, [username]);

  const copyToClipboard = () => {
    if (publicUrl) {
      navigator.clipboard.writeText(publicUrl);
      toast({ title: 'Copied to clipboard!' });
    }
  };

  if (!username) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your bio link</CardTitle>
        <CardDescription>
          This is the public URL your audience will use to find your items.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between rounded-md border bg-muted px-4 py-2 gap-x-4 gap-y-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted-foreground truncate">
              {displayUrl}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="ghost" size="icon" onClick={copyToClipboard}>
              <Copy className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" asChild>
              <Link href={publicUrl} target="_blank">
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user, userProfile, isUserLoading } = useUser();

  if (isUserLoading || !user) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <HydrationSafe>
        <BioLinkCard username={userProfile?.username} />
      </HydrationSafe>
      <Card>
        <CardHeader>
          <CardTitle>Recent Items</CardTitle>
           <CardDescription>
            A quick look at the items you've added most recently.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RecentItemsList userId={user.uid} />
        </CardContent>
      </Card>
    </div>
  );
}
