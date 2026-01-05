"use client";

import { useState } from 'react';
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
import type { User, Item } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

export default function ItemsTable({ user }: { user: User }) {
  const [items, setItems] = useState<Item[]>(user.items);
  const { toast } = useToast();

  const handleStatusChange = (itemId: string, newStatus: boolean) => {
    setItems(prevItems =>
      prevItems.map(item =>
        item.id === itemId ? { ...item, status: newStatus ? 'active' : 'archived' } : item
      )
    );
  };
  
  const handleFeatureChange = (itemId: string, newFeatured: boolean) => {
    const featuredCount = items.filter(item => item.isFeatured).length;
    const planLimit = user.plan === 'pro' ? 3 : 1;

    if (newFeatured && featuredCount >= planLimit) {
      toast({
        variant: "destructive",
        title: `${user.plan === 'pro' ? 'Pro' : 'Free'} plan limit reached`,
        description: `You can only feature ${planLimit} item(s).`,
      });
      return;
    }
    
    setItems(prevItems =>
      prevItems.map(item =>
        item.id === itemId ? { ...item, isFeatured: newFeatured } : item
      )
    );
  };

  const copyLink = (itemNumber: number) => {
    navigator.clipboard.writeText(`Item #${itemNumber}`);
    toast({ title: "Copied to clipboard!", description: `Reference "Item #${itemNumber}" in your posts.` });
  };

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
        {items.map((item) => (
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
                  data-ai-hint={item.imageHint}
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
