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
import AddItemForm from '@/components/dashboard/add-item-form';
import { Separator } from '@/components/ui/separator';

export default function ProductsPage() {
  const { user, isUserLoading } = useUser();

  if (isUserLoading || !user) {
    return (
       <div className="space-y-8">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Products</h1>
        <p className="text-muted-foreground">
          Add and manage your item numbers and affiliate links.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add New Item</CardTitle>
        </CardHeader>
        <CardContent>
          <AddItemForm userId={user.uid} />
        </CardContent>
      </Card>
      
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
