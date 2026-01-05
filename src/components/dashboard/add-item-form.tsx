'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, PlusCircle, ShoppingCart, Sparkles } from "lucide-react";
import type { Item, AddItemFormFetchedDetails } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useFirestore } from '@/firebase';
import { collection, getDocs, addDoc } from 'firebase/firestore';
import { extractProductDetails } from '@/ai/flows/extract-product-details';
import { placeholderImages } from '@/lib/placeholder-images.json';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { generateCaption } from '@/ai/flows/generate-caption';
import { Textarea } from '../ui/textarea';


export default function AddItemForm({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingCaption, setIsGeneratingCaption] = useState(false);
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
            description: "We couldn't automatically get the product details. Please enter them manually.",
        });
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
        caption: '',
      });

      setStep(2);
      handleGenerateCaption(details.productTitle);

    } catch(e) {
      console.error(e);
      toast({
        variant: "destructive",
        title: "Could not fetch details",
        description: "An unexpected error occurred while fetching product details."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateCaption = async (title?: string) => {
    if (!title || title.startsWith('Could not extract')) return;
    setIsGeneratingCaption(true);
    try {
      const { caption } = await generateCaption({ productTitle: title });
      setFetchedDetails(prev => prev ? { ...prev, caption } : null);
    } catch (e) {
      console.error(e);
       toast({
        variant: "default",
        title: "Could not generate caption",
        description: "The AI failed to generate a caption. You can write your own."
      });
    } finally {
      setIsGeneratingCaption(false);
    }
  };

  const handleConfirm = async () => {
    if (!fetchedDetails || !userId || !fetchedDetails.productTitle) return;
    
    if (fetchedDetails.productTitle.startsWith('Could not extract')) {
       toast({
            variant: "destructive",
            title: "Missing Title",
            description: "Please enter a product title before adding the item.",
        });
        return;
    }

    const itemsRef = collection(firestore, 'users', userId, 'products');
    const itemsSnapshot = await getDocs(itemsRef);
    const newItemNumber = itemsSnapshot.size + 1;
    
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
      caption: fetchedDetails.caption,
    };
    
    addDocumentNonBlocking(itemsRef, newItem);

    toast({
      title: "Item Added!",
      description: `Item #${newItemNumber} has been added to your list.`,
    });
    handleOpenChange(false);
  };
  
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setOpen(true);
    } else {
      setOpen(false);
      setTimeout(() => {
        setStep(1);
        setUrl('');
        setIsLoading(false);
        setIsGeneratingCaption(false);
        setFetchedDetails(null);
      }, 300);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Item
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a New Item</DialogTitle>
          <DialogDescription>
            {step === 1 
              ? "Paste an affiliate link to get started. We'll extract the details."
              : "Review the extracted details and confirm to add the item."
            }
          </DialogDescription>
        </DialogHeader>
        
        {step === 1 && (
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="url" className="text-right">
                URL
              </Label>
              <Input
                id="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="col-span-3"
                placeholder="https://shopee.com/product/..."
              />
            </div>
          </div>
        )}

        {step === 2 && fetchedDetails && (
          <div className="grid gap-4 py-4">
            <div className="space-y-4">
               {fetchedDetails.imageUrl && (
                 <div className="w-full h-48 mx-auto relative rounded-lg overflow-hidden border">
                    <Image
                      src={fetchedDetails.imageUrl}
                      alt={fetchedDetails.productTitle || 'Product Image'}
                      fill
                      className="object-cover"
                      data-ai-hint={fetchedDetails.imageHint}
                    />
                  </div>
               )}
              <div>
                <Label>Product Title</Label>
                <Input value={fetchedDetails.productTitle} onChange={(e) => setFetchedDetails({...fetchedDetails, productTitle: e.target.value})} />
              </div>
               <div>
                  <Label className="flex items-center gap-2">
                    AI-Generated Caption
                    {isGeneratingCaption && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                  </Label>
                  <Textarea 
                    placeholder={isGeneratingCaption ? "Generating caption with AI..." : "Could not generate caption."}
                    value={fetchedDetails.caption} 
                    onChange={(e) => setFetchedDetails({...fetchedDetails, caption: e.target.value})} 
                    rows={4}
                    className="mt-1"
                  />
                   <Button 
                      variant="ghost" 
                      size="sm" 
                      className="mt-1 text-accent"
                      onClick={() => handleGenerateCaption(fetchedDetails.productTitle)}
                      disabled={isGeneratingCaption}
                    >
                      <Sparkles className="mr-2 h-4 w-4" />
                      Regenerate
                   </Button>
               </div>
              <div className='flex gap-4'>
                <div className='flex-1'>
                  <Label>Platform</Label>
                  <div className="flex items-center gap-2 h-10 w-full rounded-md border border-input bg-muted px-3 py-2 text-sm">
                    <ShoppingCart className="h-4 w-4 text-muted-foreground" /> 
                    <span>{fetchedDetails.platform}</span>
                  </div>
                </div>
                 <div className='flex-1'>
                  <Label>Final URL</Label>
                  <Input value={fetchedDetails.finalUrl} readOnly />
                </div>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          {step === 1 && (
            <Button onClick={handleFetchDetails} disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Fetch Details
            </Button>
          )}
          {step === 2 && (
             <div className='flex justify-end gap-2 w-full'>
                <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
                <Button onClick={handleConfirm}>Confirm & Add Item</Button>
             </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
