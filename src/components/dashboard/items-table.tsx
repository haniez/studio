'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Star, Archive, ArchiveRestore } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Item } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useCollection, useFirestore } from '@/firebase';
import { collection, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { cn } from "@/lib/utils";
import { useMemo } from "react";

export default function ItemsTable({ userId }: { userId: string }) {
  const firestore = useFirestore();
  const itemsQuery = useMemo(() => {
    if (!firestore || !userId) return null;
    return query(
      collection(firestore, 'users', userId, 'products'),
      orderBy('itemNumber', 'asc')
    )
  }, [firestore, userId]
  );
  const { data: items, isLoading } = useCollection<Item>(itemsQuery);
  const { toast } = useToast();
  // This should come from user data, hardcoded for now.
  const userPlan = 'pro'; 

  const handleFeatureChange = async (item: Item) => {
    if (!firestore) return;
    const featuredCount = items?.filter(i => i.isFeatured).length || 0;
    const planLimit = userPlan === 'pro' ? 3 : 1;
    const newFeatured = !item.isFeatured;

    if (newFeatured && featuredCount >= planLimit) {
      toast({
        variant: "destructive",
        title: `${userPlan === 'pro' ? 'Pro' : 'Free'} plan limit reached`,
        description: `You can only feature ${planLimit} item(s).`,
      });
      return;
    }
    
    const itemRef = doc(firestore, 'users', userId, 'products', item.id);
    await updateDoc(itemRef, { isFeatured: newFeatured });
  };

  const handleArchiveChange = async (item: Item) => {
    if (!firestore) return;
    const itemRef = doc(firestore, 'users', userId, 'products', item.id);
    const newStatus = !item.isActive;
    // If we are archiving an item, it can't be featured
    const updateData: { isActive: boolean; isFeatured?: boolean } = { isActive: newStatus };
    if (!newStatus) {
      updateData.isFeatured = false;
    }
    await updateDoc(itemRef, updateData);
  }
  
  if (isLoading) {
    return <p>Loading items...</p>
  }

  if (!items || items.length === 0) {
    return (
      <div className="text-center text-muted-foreground bg-secondary/50 p-8 rounded-md">
        <p className="font-medium">You haven&apos;t added any items yet.</p>
        <p className="text-sm">Items are referenced by number. Add your first item above to get started.</p>
      </div>
    )
  }


  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-24">Item #</TableHead>
          <TableHead>Item</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right w-32">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items?.map((item) => (
          <TableRow key={item.id} className={cn(!item.isActive && 'text-muted-foreground bg-muted/50')}>
            <TableCell className="font-bold text-lg">
              #{item.itemNumber}
            </TableCell>
            <TableCell>
              <div className="font-medium">{item.title}</div>
              <div className="text-sm">{item.platform}</div>
            </TableCell>
            <TableCell>
              <Badge variant={item.isFeatured ? "default" : item.isActive ? "secondary" : "outline"}>
                {item.isFeatured ? 'Featured' : item.isActive ? 'Active' : 'Archived'}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 w-8 p-0">
                    <span className="sr-only">Open menu</span>
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                   <DropdownMenuItem onClick={() => handleFeatureChange(item)} disabled={!item.isActive && !item.isFeatured}>
                    <Star className="mr-2 h-4 w-4" />
                    {item.isFeatured ? 'Unfeature' : 'Feature'}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleArchiveChange(item)}>
                    {item.isActive ? (
                        <>
                          <Archive className="mr-2 h-4 w-4" />
                          Archive
                        </>
                    ) : (
                        <>
                          <ArchiveRestore className="mr-2 h-4 w-4" />
                          Unarchive
                        </>
                    )}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
