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
import { collection, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { cn } from "@/lib/utils";
import { useMemo } from "react";
import { useCollection } from "@/firebase/firestore/use-collection";
import { db } from "@/firebase/client";

export default function ItemsTable({ userId, searchTerm }: { userId: string, searchTerm?: string }) {
  const itemsQuery = useMemo(() => {
    if (!userId) return null;
    // Only sort by itemNumber to avoid needing a composite index.
    // All filtering will happen client-side.
    return query(
      collection(db, 'users', userId, 'products'),
      orderBy('itemNumber', 'asc')
    )
  }, [userId]
  );
  const { data: items, isLoading } = useCollection<Item>(itemsQuery);
  const { toast } = useToast();
  // This should come from user data, hardcoded for now.
  const userPlan = 'pro'; 

  const filteredItems = useMemo(() => {
    if (!items) return [];
    if (!searchTerm) return items;

    const lowercasedSearchTerm = searchTerm.toLowerCase();
    return items.filter(item => 
      item.title.toLowerCase().includes(lowercasedSearchTerm) ||
      String(item.itemNumber).includes(lowercasedSearchTerm)
    );
  }, [items, searchTerm]);

  const handleFeatureChange = async (item: Item) => {
    const featuredCount = items?.filter(i => i.isFeatured && i.isActive).length || 0;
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
    
    const itemRef = doc(db, 'users', userId, 'products', item.id);
    await updateDoc(itemRef, { isFeatured: newFeatured });
  };

  const handleArchiveChange = async (item: Item) => {
    const itemRef = doc(db, 'users', userId, 'products', item.id);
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

  if (filteredItems.length === 0) {
     return (
      <div className="text-center text-muted-foreground bg-secondary/50 p-8 rounded-md">
        <p className="font-medium">No items found.</p>
        <p className="text-sm">Your search for "{searchTerm}" did not match any items.</p>
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-24">Item #</TableHead>
          <TableHead>Item</TableHead>
          <TableHead className="hidden sm:table-cell">Status</TableHead>
          <TableHead className="text-right w-20 sm:w-32">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filteredItems.map((item) => (
          <TableRow key={item.id} className={cn(!item.isActive && 'text-muted-foreground bg-muted/50')}>
            <TableCell className="font-bold text-lg">
              #{item.itemNumber}
            </TableCell>
            <TableCell>
              <div className="font-medium truncate max-w-[150px] sm:max-w-xs">{item.title}</div>
              <div className="text-sm">{item.platform}</div>
            </TableCell>
            <TableCell className="hidden sm:table-cell">
              <Badge variant={item.isFeatured && item.isActive ? "default" : item.isActive ? "secondary" : "outline"}>
                {item.isFeatured && item.isActive ? 'Featured' : item.isActive ? 'Active' : 'Archived'}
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
                   <DropdownMenuItem onClick={() => handleFeatureChange(item)} disabled={!item.isActive}>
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
