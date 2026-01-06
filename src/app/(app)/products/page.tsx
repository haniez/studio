'use client';

import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import ItemsTable from '@/components/dashboard/items-table';
import { Skeleton } from '@/components/ui/skeleton';
import AddItemForm from '@/components/dashboard/add-item-form';
import { useUser } from '@/firebase/auth/use-user';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';

export default function ProductsPage() {
  const { user, isUserLoading } = useUser();
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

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
        <CardContent className="space-y-4">
           <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by item # or product name..."
                className="w-full pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          <ItemsTable userId={user.uid} searchTerm={debouncedSearchTerm} />
        </CardContent>
      </Card>
    </div>
  );
}
