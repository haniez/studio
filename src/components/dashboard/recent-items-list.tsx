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
import type { Item } from '@/lib/types';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Button } from "../ui/button";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Skeleton } from "../ui/skeleton";
import { useCollection } from "@/firebase/firestore/use-collection";
import { db } from "@/firebase/client";
import { useMemoFirebase } from "@/firebase/use-memo-firebase";

export default function RecentItemsList({ userId }: { userId: string }) {
  const itemsRef = useMemoFirebase(() => {
    if (!userId) return null;
    return query(
      collection(db, 'users', userId, 'products'),
      orderBy('itemNumber', 'desc'),
      limit(3)
    )
  }, [userId]);
  const { data: items, isLoading } = useCollection<Item>(itemsRef);

  if (isLoading) {
    return (
        <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
        </div>
    );
  }

  if (!items || items.length === 0) {
    return (
        <div className="text-center text-muted-foreground bg-secondary/50 p-8 rounded-md">
            <p>You haven't added any items yet.</p>
            <p className="text-sm">Once you add items, your 3 most recent will appear here.</p>
        </div>
    )
  }

  return (
    <div className="space-y-4">
        <Table>
            <TableHeader>
                <TableRow>
                <TableHead className="w-24">Item #</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Status</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {items?.map((item) => (
                <TableRow key={item.id}>
                    <TableCell className="font-bold text-lg">
                    #{item.itemNumber}
                    </TableCell>
                    <TableCell>
                    <div className="font-medium truncate max-w-[150px] sm:max-w-xs">{item.title}</div>
                    <div className="text-sm text-muted-foreground">{item.platform}</div>
                    </TableCell>
                    <TableCell className="text-right hidden sm:table-cell">
                    <Badge variant={item.isFeatured ? "default" : item.isActive ? "secondary" : "outline"}>
                        {item.isFeatured ? 'Featured' : item.isActive ? 'Active' : 'Archived'}
                    </Badge>
                    </TableCell>
                </TableRow>
                ))}
            </TableBody>
        </Table>
        <div className="flex justify-end">
            <Button variant="ghost" asChild>
                <Link href="/products">
                    View all items <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
            </Button>
        </div>
    </div>
  );
}
