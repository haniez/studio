'use client';

import { useMemo } from "react";
import { collection, doc, updateDoc, query } from 'firebase/firestore';
import { db } from "@/firebase/client";
import { useCollection } from "@/firebase/firestore/use-collection";
import { useToast } from '@/hooks/use-toast';
import type { Item } from '@/lib/types';
import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Copy, Link as LinkIcon, Archive, ArchiveRestore } from "lucide-react";
import { Label } from "../ui/label";
import { Card, CardContent } from "../ui/card";

function ItemRow({ item, userId, onFeatureChange, planLimitReached }: { item: Item, userId: string, onFeatureChange: (item: Item, featured: boolean) => void, planLimitReached: boolean }) {
  const { toast } = useToast();

  const handleStatusChange = async (newStatus: boolean) => {
    const itemRef = doc(db, 'users', userId, 'products', item.id);
    const updateData: { isActive: boolean; isFeatured?: boolean } = { isActive: newStatus };
    if (!newStatus) {
      updateData.isFeatured = false;
    }
    await updateDoc(itemRef, updateData);
  };
  
  const copyToClipboard = (text: string, successMessage: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: successMessage });
  };

  const getPublicItemUrl = (itemNumber: number) => {
     if (typeof window === 'undefined') return '';
     // This is a simplified example. In a real app, you'd get the user's actual username.
     const username = 'your-username';
     return `${window.location.origin}/${username}?search=${itemNumber}`;
  }

  const getStatus = () => {
    if (item.isFeatured && item.isActive) return { text: 'Featured', variant: 'default' as const };
    if (item.isActive) return { text: 'Active', variant: 'success' as const };
    return { text: 'Archived', variant: 'outline' as const };
  }

  const status = getStatus();

  return (
    <Card className={cn("overflow-hidden", !item.isActive && 'opacity-60 bg-muted/50')}>
      <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        {/* Left Side */}
        <div className="flex-1 space-y-1 min-w-0">
          <p className="font-bold text-2xl text-foreground">#{item.itemNumber}</p>
          <p className="text-base font-medium text-foreground truncate">{item.title}</p>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{item.platform}</span>
            <span>·</span>
            <Badge variant={status.variant} className="py-0.5 px-1.5 text-xs font-medium">{status.text}</Badge>
          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-4 self-stretch sm:self-center w-full sm:w-auto justify-between border-t sm:border-t-0 pt-4 sm:pt-0">
          <div className="flex items-center space-x-2">
              <Switch 
                  id={`featured-${item.id}`} 
                  checked={item.isFeatured}
                  onCheckedChange={(checked) => onFeatureChange(item, checked)}
                  disabled={!item.isActive || (planLimitReached && !item.isFeatured)}
              />
              <Label htmlFor={`featured-${item.id}`} className={cn("whitespace-nowrap", !item.isActive && "text-muted-foreground", (planLimitReached && !item.isFeatured) && "text-muted-foreground")}>
                  Featured
              </Label>
          </div>
          <DropdownMenu>
              <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                  <span className="sr-only">Open menu</span>
                  <MoreHorizontal className="h-4 w-4" />
              </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => copyToClipboard(String(item.itemNumber), "Item number copied!")}>
                      <Copy className="mr-2 h-4 w-4" />
                      Copy item number
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => copyToClipboard(getPublicItemUrl(item.itemNumber), "Public link copied!")}>
                      <LinkIcon className="mr-2 h-4 w-4" />
                      Copy public link
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => copyToClipboard(item.finalUrl, "Affiliate link copied!")}>
                      <Copy className="mr-2 h-4 w-4" />
                      Copy affiliate link
                  </DropdownMenuItem>
                  {item.isActive ? (
                      <DropdownMenuItem onClick={() => handleStatusChange(false)}>
                          <Archive className="mr-2 h-4 w-4" />
                          Archive
                      </DropdownMenuItem>
                  ) : (
                      <DropdownMenuItem onClick={() => handleStatusChange(true)}>
                          <ArchiveRestore className="mr-2 h-4 w-4" />
                          Unarchive
                      </DropdownMenuItem>
                  )}
              </DropdownMenuContent>
          </DropdownMenu>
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
  const userPlan = 'pro'; 
  const planLimit = userPlan === 'pro' ? 3 : 1;

  const handleFeatureChange = async (item: Item, newFeatured: boolean) => {
    const featuredCount = items?.filter(i => i.isFeatured && i.isActive).length || 0;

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
        // 1. Featured items first
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;

        // 2. Active items before archived
        if (a.isActive && !b.isActive) return -1;
        if (!a.isActive && b.isActive) return 1;

        // 3. Sort by item number
        return a.itemNumber - b.itemNumber;
    });
  }, [items, searchTerm]);

  const planLimitReached = (items?.filter(i => i.isFeatured && i.isActive).length || 0) >= planLimit;

  if (isLoading) {
    return <div className="text-center p-8">Loading items...</div>;
  }

  if (!items || items.length === 0) {
    return (
      <div className="text-center text-muted-foreground p-8 rounded-md min-h-48 flex flex-col justify-center items-center">
        <p className="font-medium">No items yet.</p>
        <p className="text-sm">Paste a Shopee or Lazada link to add your first product.</p>
      </div>
    );
  }

  if (searchTerm && sortedAndFilteredItems.length === 0) {
     return (
      <div className="text-center text-muted-foreground p-8 rounded-md min-h-48 flex flex-col justify-center items-center">
        <p className="font-medium">No items found.</p>
        <p className="text-sm">Your search for "{searchTerm}" did not match any items.</p>
      </div>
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
