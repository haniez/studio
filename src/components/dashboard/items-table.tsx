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
import { MoreHorizontal, Copy, Link as LinkIcon, Edit } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Item } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { collection, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { cn } from "@/lib/utils";
import { useMemo } from "react";
import { useCollection } from "@/firebase/firestore/use-collection";
import { db } from "@/firebase/client";
import { Switch } from "../ui/switch";

export default function ItemsTable({ userId, searchTerm }: { userId: string, searchTerm?: string }) {
  const itemsQuery = useMemo(() => {
    if (!userId) return null;
    return query(
      collection(db, 'users', userId, 'products'),
      orderBy('itemNumber', 'asc')
    )
  }, [userId]);
  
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

  const handleFeatureChange = async (item: Item, newFeatured: boolean) => {
    const featuredCount = items?.filter(i => i.isFeatured && i.isActive).length || 0;
    const planLimit = userPlan === 'pro' ? 3 : 1;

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

  const handleStatusChange = async (item: Item, newStatus: boolean) => {
    const itemRef = doc(db, 'users', userId, 'products', item.id);
    const updateData: { isActive: boolean; isFeatured?: boolean } = { isActive: newStatus };
    // If we are archiving an item, it can't be featured
    if (!newStatus) {
      updateData.isFeatured = false;
    }
    await updateDoc(itemRef, updateData);
  }

  const copyToClipboard = (text: string, successMessage: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: successMessage });
  };

  const getPublicItemUrl = (item: Item) => {
    // This is a simplified version. A real implementation might need user's public username.
    // For now, it copies the direct affiliate link as a fallback.
     if (typeof window === 'undefined') return item.finalUrl;
     return `${window.location.origin}/#search=${item.itemNumber}`;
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
          <TableHead>Item</TableHead>
          <TableHead className="w-32">Status</TableHead>
          <TableHead className="w-32">Featured</TableHead>
          <TableHead className="text-right w-20">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filteredItems.map((item) => (
          <TableRow key={item.id} className={cn(!item.isActive && 'text-muted-foreground bg-muted/50')}>
            <TableCell>
              <div className="font-bold text-lg">#{item.itemNumber}</div>
              <div className="text-sm text-muted-foreground truncate max-w-[150px] sm:max-w-xs">{item.title}</div>
            </TableCell>
            <TableCell>
               <div className="flex flex-col gap-2">
                 <Switch
                    id={`status-${item.id}`}
                    checked={item.isActive}
                    onCheckedChange={(checked) => handleStatusChange(item, checked)}
                    aria-label="Toggle item status"
                  />
                  <Badge variant={item.isActive ? "secondary" : "outline"}>
                    {item.isActive ? 'Active' : 'Archived'}
                  </Badge>
               </div>
            </TableCell>
             <TableCell>
               <Switch
                  id={`featured-${item.id}`}
                  checked={item.isFeatured}
                  onCheckedChange={(checked) => handleFeatureChange(item, checked)}
                  disabled={!item.isActive}
                  aria-label="Toggle featured status"
                />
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
                   <DropdownMenuItem onClick={() => copyToClipboard(getPublicItemUrl(item), "Public link copied!")}>
                    <LinkIcon className="mr-2 h-4 w-4" />
                    Copy public link
                  </DropdownMenuItem>
                   <DropdownMenuItem onClick={() => copyToClipboard(item.finalUrl, "Affiliate link copied!")}>
                    <Copy className="mr-2 h-4 w-4" />
                    Copy affiliate link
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
