'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Copy } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Item } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, updateDoc } from 'firebase/firestore';

export default function ItemsTable({ userId }: { userId: string }) {
  const firestore = useFirestore();
  const itemsRef = useMemoFirebase(() => collection(firestore, 'users', userId, 'products'), [firestore, userId]);
  const { data: items, isLoading } = useCollection<Item>(itemsRef);
  const { toast } = useToast();
  // We need to know the user's plan to enforce limits. This should come from user data.
  const userPlan = 'pro'; // Hardcoded for now, should be dynamic

  const handleStatusChange = async (itemId: string, newStatus: boolean) => {
    const itemRef = doc(firestore, 'users', userId, 'products', itemId);
    await updateDoc(itemRef, { status: newStatus ? 'active' : 'archived' });
  };
  
  const handleFeatureChange = async (itemId: string, newFeatured: boolean) => {
    const featuredCount = items?.filter(item => item.isFeatured).length || 0;
    const planLimit = userPlan === 'pro' ? 3 : 1;

    if (newFeatured && featuredCount >= planLimit) {
      toast({
        variant: "destructive",
        title: `${userPlan === 'pro' ? 'Pro' : 'Free'} plan limit reached`,
        description: `You can only feature ${planLimit} item(s).`,
      });
      return;
    }
    
    const itemRef = doc(firestore, 'users', userId, 'products', itemId);
    await updateDoc(itemRef, { isFeatured: newFeatured });
  };

  const copyLink = (itemNumber: number) => {
    navigator.clipboard.writeText(`Item #${itemNumber}`);
    toast({ title: "Copied to clipboard!", description: `Reference "Item #${itemNumber}" in your posts.` });
  };
  
  if (isLoading) {
    return <p>Loading items...</p>
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-24">Item #</TableHead>
          <TableHead>Product</TableHead>
          <TableHead className="w-24">Status</TableHead>
          <TableHead className="w-24">Featured</TableHead>
          <TableHead className="text-right w-24">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items?.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="font-medium text-lg">
              {item.itemNumber}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-4">
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  width={48}
                  height={48}
                  className="rounded-md object-cover"
                  data-ai-hint={item.imageHint || 'product photo'}
                />
                <div>
                  <div className="font-medium">{item.title}</div>
                  <div className="text-sm text-muted-foreground">{item.platform}</div>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                 <Switch
                  id={`status-${item.id}`}
                  checked={item.status === 'active'}
                  onCheckedChange={(checked) => handleStatusChange(item.id, checked)}
                />
                <Badge variant={item.status === 'active' ? 'default' : 'secondary'}>
                  {item.status === 'active' ? 'Active' : 'Archived'}
                </Badge>
              </div>
            </TableCell>
            <TableCell>
               <Switch
                id={`featured-${item.id}`}
                checked={item.isFeatured}
                onCheckedChange={(checked) => handleFeatureChange(item.id, checked)}
                disabled={item.status === 'archived'}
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
                  <DropdownMenuItem onClick={() => copyLink(item.itemNumber)}>
                    <Copy className="mr-2 h-4 w-4" />
                    Copy "#" reference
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
