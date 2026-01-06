'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import ItemsTable from '@/components/dashboard/items-table';
import { useUser } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';

export default function ProductsPage() {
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
          <CardTitle>Your Item List</CardTitle>
          <CardDescription>
            Manage item numbers and links. You can activate, archive, and feature items.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ItemsTable userId={user.uid} />
        </CardContent>
      </Card>
    </div>
  );
}
