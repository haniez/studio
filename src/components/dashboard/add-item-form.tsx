'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ShoppingCart, Copy, Zap, Info } from "lucide-react";
import type { Item, AddItemFormFetchedDetails } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { collection, getDocs } from 'firebase/firestore';
import { extractProductDetails } from '@/ai/flows/extract-product-details';
import imageData from '@/lib/placeholder-images.json';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Card, CardContent } from '../ui/card';
import { Skeleton } from '../ui/skeleton';
import { db } from '@/firebase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../ui/dialog';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

type NewItemInfo = {
  itemNumber: number;
  title: string;
};

const PLAN_LIMITS = {
  free: 10,
  pro: 500,
};

export default function AddItemForm({ userId, planId, itemCount }: { userId: string; planId: 'free' | 'pro', itemCount: number }) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [fetchedDetails, setFetchedDetails] = useState<Partial<AddItemFormFetchedDetails> | null>(null);
  const { toast } = useToast();
  const [newItemInfo, setNewItemInfo] = useState<NewItemInfo | null>(null);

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

    // To get the next item number, we need to find the highest existing number.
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
    
    addDocumentNonBlocking(itemsRef, newItem);

    // Set info for dialog and reset form fields
    setNewItemInfo({ itemNumber: newItemNumber, title: newItem.productTitle });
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
  
  if (isAtLimit && planId === 'free') {
    return (
       <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>You've reached your limit!</AlertTitle>
        <AlertDescription className="space-y-4">
          <p>The Free plan allows up to 10 products. To add more, please upgrade to Pro.</p>
          <Button asChild>
            <Link href="/billing">
              <Zap className="mr-2 h-4 w-4" />
              Upgrade to Pro
            </Link>
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Paste a Shopee or Lazada affiliate link to automatically extract product details.
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          id="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://shopee.com.my/your-affiliate-link..."
          disabled={isLoading || !!fetchedDetails}
          className='flex-1'
        />
        {!fetchedDetails && (
          <Button onClick={handleFetchDetails} disabled={isLoading || !url} className='w-full sm:w-32'>
            {isLoading ? <Loader2 className="animate-spin" /> : 'Preview item'}
          </Button>
        )}
      </div>

      {isLoading && (
        <Card>
            <CardContent className='p-4'>
                <div className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-12 rounded-md" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-[250px]" />
                        <Skeleton className="h-4 w-[200px]" />
                    </div>
                </div>
            </CardContent>
        </Card>
      )}

      {fetchedDetails && (
        <div className="space-y-4">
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
            <Button onClick={handleConfirm}>Save item</Button>
          </div>
        </div>
      )}

      <Dialog open={!!newItemInfo} onOpenChange={(isOpen) => !isOpen && handleCloseDialog()}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Item Added Successfully!</DialogTitle>
                <DialogDescription>
                    Your new item is now live. You can copy the item number to use in your posts.
                </DialogDescription>
            </DialogHeader>
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                <p className="text-sm text-muted-foreground">Item Number</p>
                <p className="text-2xl font-bold">#{newItemInfo?.itemNumber}</p>
                <p className="text-sm text-muted-foreground truncate">{newItemInfo?.title}</p>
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

    </div>
  );
}
