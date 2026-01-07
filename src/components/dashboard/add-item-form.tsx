'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ShoppingCart, Copy, Zap, Info, Plus } from "lucide-react";
import type { Item, AddItemFormFetchedDetails } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { collection, getDocs, query } from 'firebase/firestore';
import { extractProductDetails } from '@/ai/flows/extract-product-details';
import imageData from '@/lib/placeholder-images.json';
import { Card, CardContent } from '../ui/card';
import { Skeleton } from '../ui/skeleton';
import { db } from '@/firebase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../ui/dialog';
import { cn } from '@/lib/utils';
import { addDoc } from 'firebase/firestore';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemoFirebase } from '@/firebase/use-memo-firebase';

type NewItemInfo = {
  itemNumber: number;
  productTitle: string;
};

const PLAN_LIMITS = {
  free: 10,
  pro: 500,
};

export default function AddItemForm({ userId, planId, onProductAdded }: { userId: string; planId: 'free' | 'pro', onProductAdded: () => void }) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [fetchedDetails, setFetchedDetails] = useState<Partial<AddItemFormFetchedDetails> | null>(null);
  const { toast } = useToast();
  const [newItemInfo, setNewItemInfo] = useState<NewItemInfo | null>(null);

  // This hook fetches the count of items to determine if the user is at their limit.
  // It's independent of the full item list used for display.
  const countQuery = useMemoFirebase(() => {
    if (!userId) return null;
    return query(collection(db, 'users', userId, 'products'));
  }, [userId]);
  const { data: items, isLoading: isCountLoading } = useCollection(countQuery);
  const itemCount = useMemo(() => items?.length || 0, [items]);

  const limit = PLAN_LIMITS[planId];
  const isAtLimit = itemCount >= limit;

  const handleFetchDetails = async () => {
    if (!url) {
      toast({ variant: "destructive", title: "URL cannot be empty." });
      return;
    }
    
    setIsLoading(true);
    setFetchedDetails(null);
    
    try {
      const details = await extractProductDetails({ url });

      if (details.productTitle.startsWith('Could not extract')) {
         toast({
            variant: "destructive",
            title: "Extraction Failed",
            description: "We couldn't get the product details. You can try another link.",
        });
        setFetchedDetails(null);
        return;
      }
      
      let platform: Item['platform'] = 'Other';
      if (details.finalUrl.includes('shopee')) platform = 'Shopee';
      if (details.finalUrl.includes('lazada')) platform = 'Lazada';
      if (details.finalUrl.includes('tiktok')) platform = 'TikTok Shop';
      
      const placeholderImage = imageData.placeholderImages.find(p => p.id.startsWith('product-'));

      setFetchedDetails({
        platform,
        productTitle: details.productTitle,
        finalUrl: details.finalUrl,
        imageUrl: details.imageUrl || placeholderImage?.imageUrl || 'https://picsum.photos/seed/1/400/400',
        imageHint: placeholderImage?.imageHint || 'product photo',
      });

    } catch(e) {
      console.error(e);
      toast({
        variant: "destructive",
        title: "Could not fetch details",
        description: "An unexpected error occurred."
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const resetForm = () => {
    setUrl('');
    setFetchedDetails(null);
    setIsLoading(false);
  };

  const handleConfirm = async () => {
    if (!fetchedDetails || !userId || !fetchedDetails.productTitle || isAtLimit) return;
    
    const itemsRef = collection(db, 'users', userId, 'products');

    // This fetch is needed just before adding to get the absolute latest item number.
    const itemsSnapshot = await getDocs(itemsRef);
    const maxItemNumber = itemsSnapshot.docs.reduce((max, doc) => {
        const item = doc.data() as Item;
        return item.itemNumber > max ? item.itemNumber : max;
    }, 0);
    const newItemNumber = maxItemNumber + 1;
    
    const newItem: Omit<Item, 'id'> = {
      sellerId: userId,
      itemNumber: newItemNumber,
      productTitle: fetchedDetails.productTitle,
      finalUrl: fetchedDetails.finalUrl || url,
      platform: fetchedDetails.platform || 'Other',
      isActive: true,
      ctaLabel: `Buy from ${fetchedDetails.platform || 'store'}`,
      imageUrl: fetchedDetails.imageUrl,
      imageHint: fetchedDetails.imageHint,
    };
    
    await addDoc(itemsRef, newItem);
    onProductAdded(); // Trigger refetch on the parent page to update the main list

    setNewItemInfo({ itemNumber: newItemNumber, productTitle: newItem.productTitle });
    resetForm();
  };

  const handleCloseDialog = () => {
    setNewItemInfo(null);
  };

  const handleCopyItemNumber = () => {
    if (newItemInfo) {
        navigator.clipboard.writeText(String(newItemInfo.itemNumber));
        toast({ title: `Copied #${newItemInfo.itemNumber} to clipboard!` });
    }
  };
  
  if (isCountLoading) {
    return <Skeleton className="h-40 w-full" />;
  }

  if (isAtLimit && planId === 'free') {
    return (
       <Card className="border-dashed bg-muted/20">
         <CardContent className="p-6">
            <div className="text-center">
              <Info className="h-6 w-6 mx-auto text-muted-foreground mb-2" />
              <p className="font-semibold">You've reached your product limit</p>
              <p className="text-sm text-muted-foreground mt-1 mb-4">
                The Free plan allows up to 10 products. To add more, please upgrade to Pro.
              </p>
              <Button asChild>
                <Link href="/billing">
                  <Zap className="mr-2 h-4 w-4" /> Upgrade to Pro
                </Link>
              </Button>
            </div>
          </CardContent>
       </Card>
    )
  }

  return (
    <Card className={cn(!fetchedDetails && "border-dashed bg-background")}>
      <CardContent className="p-6 space-y-4">
        
        {!fetchedDetails && (
           <div className='text-center'>
            <div className="flex justify-center items-center mb-2">
              <div className="flex items-center justify-center h-12 w-12 rounded-full bg-secondary">
                <Plus className="h-6 w-6 text-muted-foreground" />
              </div>
            </div>
            <h3 className="text-lg font-semibold">Add new product</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Paste an affiliate link (Shopee or Lazada) to get started.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 max-w-lg mx-auto">
              <Input
                id="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://shopee.com.my/your-affiliate-link..."
                disabled={isLoading}
                className='flex-1'
              />
              <Button onClick={handleFetchDetails} disabled={isLoading || !url} className='w-full sm:w-auto'>
                {isLoading ? <Loader2 className="animate-spin" /> : 'Add product'}
              </Button>
            </div>
          </div>
        )}
        
        {isLoading && !fetchedDetails && (
            <div className="flex items-center space-x-4">
                <Skeleton className="h-12 w-12 rounded-md" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-[250px]" />
                    <Skeleton className="h-4 w-[200px]" />
                </div>
            </div>
        )}

        {fetchedDetails && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Confirm New Product</h3>
            <Card>
              <CardContent className="p-4 grid grid-cols-[auto_1fr] items-center gap-4">
                {fetchedDetails.imageUrl && (
                  <Image
                      src={fetchedDetails.imageUrl}
                      alt={fetchedDetails.productTitle || 'Item'}
                      width={48}
                      height={48}
                      className="rounded-md border bg-muted"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-medium truncate">{fetchedDetails.productTitle}</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4" /> 
                    {`CTA: Buy from ${fetchedDetails.platform || 'store'}`}
                  </p>
                </div>
              </CardContent>
            </Card>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={resetForm}>Cancel</Button>
              <Button onClick={handleConfirm}>Save product</Button>
            </div>
          </div>
        )}

        <Dialog open={!!newItemInfo} onOpenChange={(isOpen) => !isOpen && handleCloseDialog()}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>Product Added Successfully!</DialogTitle>
                  <DialogDescription>
                      Your new product is now live. You can copy the item number to use in your posts.
                  </DialogDescription>
              </DialogHeader>
              <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                  <p className="text-sm text-muted-foreground">Item Number</p>
                  <p className="text-2xl font-bold">#{newItemInfo?.itemNumber}</p>
                  <p className="text-sm text-muted-foreground truncate">{newItemInfo?.productTitle}</p>
              </div>
              <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between gap-2">
                   <Button onClick={handleCopyItemNumber} variant="outline" className="w-full sm:w-auto">
                      <Copy className="mr-2 h-4 w-4" />
                      Copy #
                  </Button>
                  <Button onClick={handleCloseDialog} className="w-full sm:w-auto">
                      Done
                  </Button>
              </DialogFooter>
          </DialogContent>
        </Dialog>

      </CardContent>
    </Card>
  );
}
