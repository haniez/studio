'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Card,
  CardHeader,
} from '@/components/ui/card';
import ItemsTable from '@/components/dashboard/items-table';
import { Skeleton } from '@/components/ui/skeleton';
import AddItemForm from '@/components/dashboard/add-item-form';
import { useUser } from '@/firebase/auth/use-user';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Zap } from 'lucide-react';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection, query, doc, deleteDoc } from 'firebase/firestore';
import { db } from '@/firebase/client';
import { Item } from '@/lib/types';
import { useMemoFirebase } from '@/firebase/use-memo-firebase';
import { useToast } from '@/hooks/use-toast';

const PLAN_LIMITS = {
  free: 10,
  pro: 500,
};

function PlanUsageIndicator({ planId, itemCount }: { planId: 'free' | 'pro', itemCount: number }) {
  const limit = PLAN_LIMITS[planId];
  const isFree = planId === 'free';
  const progressValue = (itemCount / limit) * 100;

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2 flex-grow">
            <div className="flex justify-between items-center">
                <p className="font-semibold">{isFree ? 'Free Plan' : 'Pro Plan'}</p>
                <p className="text-sm text-muted-foreground">
                  {itemCount} / {limit} products
                </p>
            </div>
            <Progress value={progressValue} className="w-full" />
          </div>
          {isFree && itemCount >= limit && (
            <Button asChild size="sm" className="w-full sm:w-auto shrink-0">
              <Link href="/billing">
                <Zap className="mr-2 h-4 w-4" /> Upgrade to Pro
              </Link>
            </Button>
          )}
      </CardHeader>
    </Card>
  );
}


export default function ProductsPage() {
  const { user, userProfile, isUserLoading } = useUser();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const itemsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, 'users', user.uid, 'products'));
  }, [user]);

  const { data: items, isLoading: areItemsLoading } = useCollection<Item>(itemsQuery);

  const isLoading = isUserLoading || areItemsLoading;

  const handleProductDeleted = async (productId: string, itemNumber: number) => {
    if (!user) return;
    const itemRef = doc(db, 'users', user.uid, 'products', productId);
    try {
      await deleteDoc(itemRef);
      toast({
        title: "Product Deleted",
        description: `Item #${itemNumber} has been permanently deleted.`
      });
    } catch (error) {
      console.error("Error deleting product:", error);
      toast({
        variant: "destructive",
        title: "Error Deleting Product",
        description: "Could not delete the product. Please try again."
      });
    }
  };


  if (isLoading || !user || !userProfile || !items) {
    return (
       <div className="space-y-8">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  
  const planId = userProfile.planId;
  const itemCount = items.length;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Products</h1>
        <p className="text-muted-foreground">
          Add and manage your item numbers and affiliate links.
        </p>
      </div>
      
      <PlanUsageIndicator planId={planId} itemCount={itemCount} />

      <AddItemForm userId={user.uid} planId={planId} itemCount={itemCount} />
      
      <div className="space-y-4">
         <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by item #, product name, or platform..."
              className="w-full pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <ItemsTable 
            userId={user.uid} 
            searchTerm={debouncedSearchTerm} 
            items={items}
            planId={planId}
            onProductDeleted={handleProductDeleted}
          />
      </div>
    </div>
  );
}
