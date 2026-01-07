
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import {
  collection,
  query,
  onSnapshot,
  doc,
  deleteDoc,
  orderBy,
} from 'firebase/firestore';
import { db } from '@/firebase/client';
import type { Item } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Trash2, Loader2, ShoppingCart, Search } from 'lucide-react';
import AddItemForm from '@/components/dashboard/add-item-form';
import { Input } from '@/components/ui/input';

function ProductCard({
  item,
  onDelete,
  isDeleting,
}: {
  item: Item;
  onDelete: () => void;
  isDeleting: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-4 flex justify-between items-center">
        <div>
          <p className="font-bold">#{item.itemNumber}</p>
          <p className="text-muted-foreground">{item.title}</p>
        </div>
        <div className="flex items-center gap-2">
          {isDeleting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Button variant="ghost" size="icon" onClick={onDelete}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ProductsPage() {
  const { user } = useUser();
  const [products, setProducts] = useState<Item[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!user?.uid) {
      setIsLoading(false);
      return;
    }

    const q = query(
      collection(db, 'users', user.uid, 'products'),
      orderBy('itemNumber', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const productList = snapshot.docs.map(
          (d) => ({ id: d.id, ...d.data() } as Item)
        );
        setProducts(productList);
        setIsLoading(false);
      },
      (error) => {
        console.error('Error fetching products:', error);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const handleDelete = async (id: string) => {
    if (!user?.uid) return;
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'products', id));
      // Temporary hard refresh to prevent render loop
      window.location.href = '/products';
    } catch (error) {
      console.error('Error deleting product:', error);
      setDeletingId(null);
    }
  };

  const filteredProducts = useMemo(() => {
    if (!searchQuery) {
      return products;
    }
    return products.filter((product) =>
      product.title && product.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [products, searchQuery]);


  if (isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Products</h1>
        <p className="text-muted-foreground">
          Add and manage your item numbers and affiliate links.
        </p>
      </div>

      <AddItemForm userId={user?.uid!} />
      
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search by product name..."
          className="w-full pl-10"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="space-y-4">
        {filteredProducts.length > 0 ? (
          filteredProducts.map((item) => (
            <ProductCard
              key={item.id}
              item={item}
              isDeleting={deletingId === item.id}
              onDelete={() => handleDelete(item.id)}
            />
          ))
        ) : (
          <Card>
            <CardContent className="text-center text-muted-foreground p-8 rounded-md min-h-48 flex flex-col justify-center items-center">
              <ShoppingCart className="h-10 w-10 mb-4" />
              <p className="font-medium">{searchQuery ? "No products found" : "You haven't added any products yet."}</p>
              <p className="text-sm">
                {searchQuery ? "Try a different search term." : "Once you add a product, it will show up here."}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
