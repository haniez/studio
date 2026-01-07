'use client';

import { useMemo, useState } from "react";
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from "@/firebase/client";
import { useToast } from '@/hooks/use-toast';
import type { Item } from '@/lib/types';
import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, Archive, ArchiveRestore, MoreVertical, Loader2, Lock } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ShoppingCart } from "lucide-react";

function EmptyState() {
  return (
    <Card className="border-dashed">
      <CardContent className="text-center text-muted-foreground p-8 rounded-md min-h-48 flex flex-col justify-center items-center">
        <ShoppingCart className="h-10 w-10 mb-4" />
        <p className="font-medium">You haven't added any products yet.</p>
        <p className="text-sm">Once you add a product, it will show up here.</p>
      </CardContent>
    </Card>
  )
}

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

function ProductCard({ 
  item, 
  userId, 
  isLocked,
  isDeleting,
  onDelete
}: { 
  item: Item, 
  userId: string, 
  isLocked: boolean,
  isDeleting: boolean,
  onDelete: () => Promise<void>
}) {
  const { toast } = useToast();
  
  const handleStatusChange = async () => {
    if (isLocked) return;
    const itemRef = doc(db, 'users', userId, 'products', item.id);
    await updateDoc(itemRef, { isActive: !item.isActive });
    toast({
      title: item.isActive ? "Product Archived" : "Product Activated",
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
    <Card className={cn("overflow-hidden w-full", !item.isActive && 'bg-muted/50', (isLocked || isDeleting) && 'opacity-60 border-dashed')}>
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
        <div className="flex items-center justify-end">
            <div className="flex items-center gap-2">
                {isDeleting && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                         <Button variant="ghost" size="icon" className="h-8 w-8" disabled={isDeleting}>
                            <MoreVertical className="h-4 w-4" />
                            <span className="sr-only">More actions</span>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <ArchiveMenuItem />
                        <DropdownMenuSeparator />
                        <DeleteConfirmationDialog onConfirm={onDelete}>
                             <div className={cn(
                                "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors text-destructive focus:bg-accent focus:text-accent-foreground",
                                isLocked && "opacity-50 cursor-not-allowed"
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


export default function ItemsTable({ userId, searchTerm, items, planId }: { userId: string, searchTerm?: string, items: Item[], planId: 'free' | 'pro' }) {
  const { toast } = useToast();
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  
  const sortedItems = useMemo(() => {
    if (!items) return [];
    return [...items].sort((a, b) => a.itemNumber - b.itemNumber);
  }, [items]);
  
  const filteredItems = useMemo(() => {
    if (!sortedItems) return [];

    return sortedItems.filter(item => {
        if (!searchTerm) return true;
        const lowercasedSearchTerm = searchTerm.toLowerCase();
        return (
            String(item.itemNumber).includes(lowercasedSearchTerm) ||
            item.productTitle?.toLowerCase().includes(lowercasedSearchTerm) ||
            item.platform.toLowerCase().includes(lowercasedSearchTerm)
        );
    });

  }, [sortedItems, searchTerm]);

  const manageableItemNumberLimit = useMemo(() => {
    const FREE_PLAN_MANAGEABLE_LIMIT = 10;
    if (planId !== 'free' || sortedItems.length <= FREE_PLAN_MANAGEABLE_LIMIT) {
      return Infinity; 
    }
    // Return the itemNumber of the 10th item
    return sortedItems[FREE_PLAN_MANAGEABLE_LIMIT - 1].itemNumber;
  }, [sortedItems, planId]);
  
  const handleDelete = async (itemId: string, itemNumber: number) => {
    const docRef = doc(db, 'users', userId, 'products', itemId);
    setIsDeletingId(itemId);
    try {
      await deleteDoc(docRef);
      toast({
        title: "Product Deleted",
        description: `Item #${itemNumber} has been permanently deleted.`
      });
      // The `onSnapshot` listener in `useCollection` will handle the UI update.
    } catch (error) {
      console.error("Error deleting product:", error);
      toast({
        variant: "destructive",
        title: "Error Deleting Product",
        description: "Could not delete the product. Please try again."
      });
    } finally {
      setIsDeletingId(null);
    }
  };

  if (!items) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-8">
            <p className="text-center text-muted-foreground">Loading products...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (items.length === 0 && !searchTerm) {
    return <EmptyState />;
  }
  
  return (
    <div className="space-y-4">
      {filteredItems.map((item) => {
        const isLocked = planId === 'free' && item.itemNumber > manageableItemNumberLimit;
        return (
          <ProductCard 
            key={item.id} 
            item={item} 
            userId={userId}
            isLocked={isLocked}
            isDeleting={isDeletingId === item.id}
            onDelete={() => handleDelete(item.id, item.itemNumber)}
          />
        );
      })}
      {searchTerm && filteredItems.length === 0 && (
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
