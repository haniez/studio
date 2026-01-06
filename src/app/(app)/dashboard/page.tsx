'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import AddItemForm from '@/components/dashboard/add-item-form';
import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Copy, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import RecentItemsList from '@/components/dashboard/recent-items-list';

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();

  const bioLink = user?.username ? `linkitem.com/${user.username}` : '';

  const copyBioLink = () => {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(bioLink);
        toast({ title: 'Copied to clipboard!', description: 'Your bio link has been copied.' });
    }
  };

  if (isUserLoading || !user) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Your bio link</CardTitle>
          <CardDescription>
            Share this link in your bio and tell buyers to search by item number (e.g. “item #12”).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex-1 w-full sm:w-auto">
            <p className="text-lg font-mono bg-muted px-4 py-2 rounded-md break-all">
              {bioLink}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={copyBioLink}>
              <Copy className="mr-2 h-4 w-4" /> Copy Link
            </Button>
            <Button asChild>
              <Link href={`/${user.username}`} target="_blank">
                <Eye className="mr-2 h-4 w-4" /> Preview
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add new item</CardTitle>
        </CardHeader>
        <CardContent>
          <AddItemForm userId={user.uid} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Items</CardTitle>
           <CardDescription>
            A quick look at the items you&apos;ve added most recently.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RecentItemsList userId={user.uid} />
        </CardContent>
      </Card>
    </div>
  );
}
