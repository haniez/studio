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

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();

  if (isUserLoading || !user) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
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
