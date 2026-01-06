'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ShoppingCart } from "lucide-react";
import type { Item, AddItemFormFetchedDetails } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useFirestore } from '@/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { extractProductDetails } from '@/ai/flows/extract-product-details';
import { placeholderImages } from '@/lib/placeholder-images.json';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Card, CardContent } from '../ui/card';
import { Skeleton } from '../ui/skeleton';

export default function AddItemForm({ userId }: { userId: string }) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [fetchedDetails, setFetchedDetails] = useState<Partial<AddItemFormFetchedDetails> | null>(null);
  const { toast } = useToast();
  const firestore = useFirestore();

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
      
      const placeholderImage = placeholderImages.find(p => p.id.startsWith('product-'));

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

  const handleConfirm = async () => {
    if (!firestore || !fetchedDetails || !userId || !fetchedDetails.productTitle) return;
    
    const itemsRef = collection(firestore, 'users', userId, 'products');

    // To get the next item number, we need to find the highest existing number.
    const q = query(itemsRef, where('sellerId', '==', userId));
    const itemsSnapshot = await getDocs(q);
    const maxItemNumber = itemsSnapshot.docs.reduce((max, doc) => {
        const item = doc.data() as Item;
        return item.itemNumber > max ? item.itemNumber : max;
    }, 0);
    const newItemNumber = maxItemNumber + 1;
    
    const newItem: Omit<Item, 'id'> = {
      sellerId: userId,
      itemNumber: newItemNumber,
      title: fetchedDetails.productTitle,
      finalUrl: fetchedDetails.finalUrl || url,
      platform: fetchedDetails.platform || 'Other',
      isActive: true,
      isFeatured: false,
      ctaLabel: `Buy from ${fetchedDetails.platform || 'store'}`,
      imageUrl: fetchedDetails.imageUrl,
      imageHint: fetchedDetails.imageHint,
    };
    
    addDocumentNonBlocking(itemsRef, newItem);

    toast({
      title: "Item Added!",
      description: `Item #${newItemNumber} has been added to your list.`,
    });

    // Reset form
    setUrl('');
    setFetchedDetails(null);
  };
  
  const resetForm = () => {
    setUrl('');
    setFetchedDetails(null);
    setIsLoading(false);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Paste a Shopee or Lazada affiliate link to automatically extract product details.
      </p>
      <div className="flex gap-2">
        <Input
          id="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://shopee.com.my/your-affiliate-link..."
          disabled={isLoading || !!fetchedDetails}
        />
        {!fetchedDetails && (
          <Button onClick={handleFetchDetails} disabled={isLoading || !url} className='w-32'>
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
            <CardContent className="p-4 flex items-center gap-4">
              {fetchedDetails.imageUrl && (
                <Image
                    src={fetchedDetails.imageUrl}
                    alt={fetchedDetails.productTitle || 'Item'}
                    width={48}
                    height={48}
                    className="rounded-md border bg-muted"
                />
              )}
              <div className="flex-1">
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
    </div>
  );
}
