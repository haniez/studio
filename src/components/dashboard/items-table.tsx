'use client';

import { useMemo, useState } from "react";
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from "@/firebase/client";
import { useToast } from '@/hooks/use-toast';
import type { Item } from '@/lib/types';
import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, Archive, ArchiveRestore, MoreVertical, Copy, Lock, Zap } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

function DeleteConfirmationDialog({ onConfirm, children }: { onConfirm: () => void, children: React.React.Node }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete your product.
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

function DisabledMenuItem({ children, tooltip }: { children: React.ReactNode, tooltip: string }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="relative flex cursor-not-allowed select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm opacity-50 outline-none">
            {children}
          </div>
        </TooltipTrigger>
        <TooltipContent side="left">
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function ProductCard({ item, userId, onProductDeleted, isLocked }: { item: Item, userId: string, onProductDeleted: () => void, isLocked: boolean }) {
  const { toast } = useToast();
  
  const handleStatusChange = async () => {
    if (isLocked) return;
    const itemRef = doc(db, 'users', userId, 'products', item.id);
    await updateDoc(itemRef, { isActive: !item.isActive });
    toast({
      title: item.isActive ? "Product Archived" : "Product Activated",
    });
    onProductDeleted(); // Refetch to ensure list state is fresh
  };
  
  const handleDelete = async () => {
    const itemRef = doc(db, 'users', userId, 'products', item.id);
    await deleteDoc(itemRef);
    toast({
      title: "Product Deleted",
      description: `Item #${item.itemNumber} has been permanently deleted.`
    });
    onProductDeleted();
  };

  const handleCopyItemNumber = () => {
    navigator.clipboard.writeText(String(item.itemNumber));
    toast({
      title: "Item number copied",
    });
  };

  const ArchiveMenuItem = () => {
    if (isLocked) {
      return (
        <DisabledMenuItem tooltip="Upgrade to Pro to manage this product">
          {item.isActive ? <Archive className="mr-2 h-4 w-4" /> : <ArchiveRestore className="mr-2 h-4 w-4" />}
          <span>{item.isActive ? 'Archive' : 'Activate'}</span>
        </DisabledMenuItem>
      );
    }
    return (
      <DropdownMenuItem onClick={handleStatusChange}>
        {item.isActive ? (
          <>
            <Archive className="mr-2 h-4 w-4" />
            <span>Archive</span>
          </>
        ) : (
          <>
            <ArchiveRestore className="mr-2 h-4 w-4" />
            <span>Activate</span>
          </>
        )}
      </DropdownMenuItem>
    );
  };

  return (
    <Card className={cn("overflow-hidden w-full", !item.isActive && 'bg-muted/50', isLocked && 'opacity-60 border-dashed')}>
      <CardContent className="p-4 space-y-4">
        {/* Row 1: Product Identity */}
        <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
                <Badge variant="secondary" className="text-base font-bold shrink-0">#{item.itemNumber}</Badge>
                <div className="flex-grow min-w-0">
                    <p className="font-medium text-foreground leading-tight line-clamp-2">{item.productTitle}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{item.platform}</span>
                        {!item.isActive && <Badge variant="outline" className="text-xs">Archived</Badge>}
                    </div>
                </div>
            </div>
            {isLocked && (
                <Badge variant="outline" className="text-yellow-600 border-yellow-500 shrink-0">
                    <Lock className="mr-1.5 h-3 w-3" />
                    Pro
                </Badge>
            )}
        </div>
        
        {/* Row 2: Actions */}
        <div className="flex items-center justify-between">
            <Button variant="ghost" className="h-auto p-1 text-sm text-muted-foreground hover:bg-muted" onClick={handleCopyItemNumber}>
                <Copy className="mr-2 h-3 w-3" />
                Item #{item.itemNumber}
            </Button>
            <div className="flex items-center gap-2">
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                         <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                            <span className="sr-only">More actions</span>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <ArchiveMenuItem />
                        <DropdownMenuSeparator />
                        <DeleteConfirmationDialog onConfirm={handleDelete}>
                             <div className={cn(
                                "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors text-destructive focus:bg-accent focus:text-accent-foreground"
                                )}>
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


export default function ItemsTable({ userId, searchTerm, items, planId, onProductDeleted }: { userId: string, searchTerm?: string, items: Item[], planId: 'free' | 'pro', onProductDeleted: () => void }) {
  const FREE_PLAN_MANAGEABLE_LIMIT = 10;
  
  const sortedAndFilteredItems = useMemo(() => {
    if (!items) return [];

    const filtered = items.filter(item => {
        if (!searchTerm) return true;
        const lowercasedSearchTerm = searchTerm.toLowerCase();
        return (
            String(item.itemNumber).includes(lowercasedSearchTerm) ||
            item.productTitle?.toLowerCase().includes(lowercasedSearchTerm) ||
            item.platform.toLowerCase().includes(lowercasedSearchTerm)
        );
    });

    return filtered.sort((a, b) => b.itemNumber - a.itemNumber);
  }, [items, searchTerm]);

  // For free plans, determine which items are locked.
  // Locked items are any beyond the first 10, sorted by item number.
  const manageableItemNumberLimit = useMemo(() => {
    if (planId !== 'free' || items.length <= FREE_PLAN_MANAGEABLE_LIMIT) {
      return Infinity; // Pro plan or under limit, so no items are locked
    }
    // Sort all items by itemNumber to find the 10th oldest
    const allSortedItems = [...items].sort((a, b) => a.itemNumber - b.itemNumber);
    // The limit is the item number of the 10th item.
    return allSortedItems[FREE_PLAN_MANAGEABLE_LIMIT - 1].itemNumber;
  }, [items, planId]);

  if (!items) {
    return null; // The loading state is handled by the parent page
  }

  if (items.length === 0) {
    return (
      <div className="text-center text-muted-foreground p-8 min-h-48 flex flex-col justify-center items-center">
          {/* This state is handled by the AddItemForm now */}
      </div>
    );
  }
  
  return (
    <div className="space-y-4">
      {sortedAndFilteredItems.map((item) => {
        const isLocked = planId === 'free' && item.itemNumber > manageableItemNumberLimit;
        return (
          <ProductCard 
            key={item.id} 
            item={item} 
            userId={userId}
            onProductDeleted={onProductDeleted}
            isLocked={isLocked}
          />
        );
      })}
      {searchTerm && sortedAndFilteredItems.length === 0 && (
         <Card>
            <CardContent className="text-center text-muted-foreground p-8 rounded-md min-h-48 flex flex-col justify-center items-center">
                <p className="font-medium">No products found.</p>
                <p className="text-sm">Your search for "{searchTerm}" did not match any products.</p>
            </CardContent>
        </Card>
      )}
    </div>
  );
}
