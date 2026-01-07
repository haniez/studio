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

const FREE_PLAN_MANAGEABLE_LIMIT = 10;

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

function ItemRow({ item, userId, planId }: { item: Item, userId: string, planId: 'free' | 'pro' }) {
  const { toast } = useToast();
  
  const isLocked = planId === 'free' && item.itemNumber > FREE_PLAN_MANAGEABLE_LIMIT;

  const handleStatusChange = async (newStatus: boolean) => {
    if (isLocked) return;
    const itemRef = doc(db, 'users', userId, 'products', item.id);
    const updateData: { isActive: boolean } = { isActive: newStatus };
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

  const ArchiveMenuItem = () => {
    if (isLocked) {
      return (
        <DisabledMenuItem tooltip="Upgrade to Pro to manage this product">
          <Archive className="mr-2 h-4 w-4" />
          <span>Archive</span>
        </DisabledMenuItem>
      );
    }
    return (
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
                Copy Item #{item.itemNumber}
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
                         <DropdownMenuItem onClick={handleCopyItemNumber}>
                            <Copy className="mr-2 h-4 w-4" />
                            <span>Copy item number</span>
                        </DropdownMenuItem>
                        <ArchiveMenuItem />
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


export default function ItemsTable({ userId, searchTerm, items, planId }: { userId: string, searchTerm?: string, items: Item[], planId: 'free' | 'pro' }) {
  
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

  if (!items) {
    return <div className="text-center p-8">Loading items...</div>;
  }

  if (items.length === 0) {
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
          planId={planId}
        />
      ))}
    </div>
  );
}
