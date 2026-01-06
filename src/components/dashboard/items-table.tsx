'use client';

import { useMemo, useState } from "react";
import { collection, doc, updateDoc, query, deleteDoc } from 'firebase/firestore';
import { db } from "@/firebase/client";
import { useCollection } from "@/firebase/firestore/use-collection";
import { useToast } from '@/hooks/use-toast';
import type { Item } from '@/lib/types';
import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Star, Trash2, Archive, ArchiveRestore, MoreVertical, Copy } from "lucide-react";
import { Label } from "../ui/label";
import { Card, CardContent } from "../ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../ui/alert-dialog";
import { Separator } from "../ui/separator";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/dropdown-menu";


function DeleteConfirmationDialog({ onConfirm, children }: { onConfirm: () => void, children: React.ReactNode }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete your item.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-destructive hover:bg-destructive/90">
            Yes, delete it
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}


function ItemRow({ item, userId, onFeatureChange, planLimitReached }: { item: Item, userId: string, onFeatureChange: (item: Item, featured: boolean) => void, planLimitReached: boolean }) {
  const { toast } = useToast();

  const handleStatusChange = async (newStatus: boolean) => {
    const itemRef = doc(db, 'users', userId, 'products', item.id);
    const updateData: { isActive: boolean; isFeatured?: boolean } = { isActive: newStatus };
    if (!newStatus) {
      updateData.isFeatured = false; // Un-feature when archiving
    }
    await updateDoc(itemRef, updateData);
  };
  
  const handleDelete = async () => {
    const itemRef = doc(db, 'users', userId, 'products', item.id);
    await deleteDoc(itemRef);
    toast({
      title: "Item Deleted",
      description: `Item #${item.itemNumber} has been permanently deleted.`
    });
  };

  const handleCopyItemNumber = () => {
    navigator.clipboard.writeText(String(item.itemNumber));
    toast({
      title: "Copied!",
      description: `Item #${item.itemNumber} copied to clipboard.`
    });
  };

  return (
    <Card className={cn("overflow-hidden w-full", !item.isActive && 'opacity-60 bg-muted/50')}>
      <CardContent className="p-4 space-y-4">
        {/* Row 1: Product Identity */}
        <div className="flex items-start gap-3">
          <Badge variant="secondary" className="text-base font-bold shrink-0">#{item.itemNumber}</Badge>
          <p className="font-medium text-foreground leading-tight line-clamp-2">{item.title}</p>
        </div>
        
        {/* Row 2: Metadata */}
        <p className="text-sm text-muted-foreground">{item.platform}</p>
        
        <Separator />

        {/* Row 3: Visibility & Actions */}
        <div className="flex items-center justify-between">
            <Label htmlFor={`featured-${item.id}`} className={cn(
                "flex items-center gap-2 text-sm", 
                !item.isActive && "text-muted-foreground", 
                (planLimitReached && !item.isFeatured) && "text-muted-foreground"
            )}>
                <Star className="text-yellow-500" />
                <span>Feature</span>
            </Label>
             <div className="flex items-center gap-2">
                <Switch 
                    id={`featured-${item.id}`} 
                    checked={item.isFeatured}
                    onCheckedChange={(checked) => onFeatureChange(item, checked)}
                    disabled={!item.isActive || (planLimitReached && !item.isFeatured)}
                />
                <Separator orientation="vertical" className="h-6" />
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                         <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                            <span className="sr-only">More actions</span>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                         <DropdownMenuItem onClick={handleCopyItemNumber}>
                            <Copy className="mr-2 h-4 w-4" />
                            <span>Copy item number</span>
                        </DropdownMenuItem>
                         <DropdownMenuItem onClick={() => handleStatusChange(!item.isActive)}>
                            {item.isActive ? (
                                <>
                                <Archive className="mr-2 h-4 w-4" />
                                <span>Archive</span>
                                </>
                            ) : (
                                <>
                                <ArchiveRestore className="mr-2 h-4 w-4" />
                                <span>Unarchive</span>
                                </>
                            )}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DeleteConfirmationDialog onConfirm={handleDelete}>
                            <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors text-destructive focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50">
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete</span>
                            </div>
                        </DeleteConfirmationDialog>
                    </DropdownMenuContent>
                </DropdownMenu>
             </div>
        </div>
      </CardContent>
    </Card>
  );
}


export default function ItemsTable({ userId, searchTerm }: { userId: string, searchTerm?: string }) {
  const itemsQuery = useMemo(() => {
    if (!userId) return null;
    return query(collection(db, 'users', userId, 'products'));
  }, [userId]);
  
  const { data: items, isLoading } = useCollection<Item>(itemsQuery);
  const { toast } = useToast();
  // This should be dynamic based on the user's actual plan from their profile
  const userPlan = 'pro'; 
  const planLimit = userPlan === 'pro' ? 3 : 1;

  const handleFeatureChange = async (item: Item, newFeatured: boolean) => {
    const featuredCount = items?.filter(i => i.isFeatured && i.isActive).length || 0;

    if (newFeatured && featuredCount >= planLimit) {
      toast({
        variant: "destructive",
        title: `${userPlan === 'pro' ? 'Pro' : 'Free'} plan limit reached`,
        description: `You can only feature up to ${planLimit} item(s).`,
      });
      return;
    }
    
    const itemRef = doc(db, 'users', userId, 'products', item.id);
    await updateDoc(itemRef, { isFeatured: newFeatured });
  };
  
  const sortedAndFilteredItems = useMemo(() => {
    if (!items) return [];

    const filtered = items.filter(item => {
        if (!searchTerm) return true;
        const lowercasedSearchTerm = searchTerm.toLowerCase();
        return (
            String(item.itemNumber).includes(lowercasedSearchTerm) ||
            item.title.toLowerCase().includes(lowercasedSearchTerm) ||
            item.platform.toLowerCase().includes(lowercasedSearchTerm)
        );
    });

    return filtered.sort((a, b) => {
        // Featured items first
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;

        // Active items before archived
        if (a.isActive && !b.isActive) return -1;
        if (!a.isActive && b.isActive) return 1;
        
        // Sort by item number descending (most recent first)
        return b.itemNumber - a.itemNumber;
    });
  }, [items, searchTerm]);

  const planLimitReached = (items?.filter(i => i.isFeatured && i.isActive).length || 0) >= planLimit;

  if (isLoading) {
    return <div className="text-center p-8">Loading items...</div>;
  }

  if (!items || items.length === 0) {
    return (
      <Card>
        <CardContent className="text-center text-muted-foreground p-8 rounded-md min-h-48 flex flex-col justify-center items-center">
            <p className="font-medium">No items yet.</p>
            <p className="text-sm">Paste a Shopee or Lazada link to add your first product.</p>
        </CardContent>
      </Card>
    );
  }

  if (searchTerm && sortedAndFilteredItems.length === 0) {
     return (
       <Card>
        <CardContent className="text-center text-muted-foreground p-8 rounded-md min-h-48 flex flex-col justify-center items-center">
            <p className="font-medium">No items found.</p>
            <p className="text-sm">Your search for "{searchTerm}" did not match any items.</p>
        </CardContent>
       </Card>
    );
  }

  return (
    <div className="space-y-4">
      {sortedAndFilteredItems.map((item) => (
        <ItemRow 
          key={item.id} 
          item={item} 
          userId={userId} 
          onFeatureChange={handleFeatureChange}
          planLimitReached={planLimitReached}
        />
      ))}
    </div>
  );
}
