"use client";

import { useState } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Loader2 } from 'lucide-react';
import type { User, Item } from '@/lib/types';
import { suggestFeaturedItems } from '@/ai/flows/suggest-featured-items';
import { useToast } from '@/hooks/use-toast';

export default function FeaturedItems({ user }: { user: User }) {
  const initialFeatured = user.items.filter(item => item.isFeatured && item.status === 'active');
  const [featured, setFeatured] = useState<Item[]>(initialFeatured);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSuggestion = async () => {
    setIsLoading(true);
    try {
      const result = await suggestFeaturedItems({
        items: user.items.filter(i => i.status === 'active').map(i => ({
          itemNumber: i.itemNumber,
          title: i.title,
          description: '', // Description not stored in this mock
          clickThroughRate: i.clickThroughRate
        })),
        maxItems: user.plan === 'pro' ? 3 : 1
      });

      if (result.featuredItemNumbers && result.featuredItemNumbers.length > 0) {
        const newFeatured = user.items.filter(item =>
          result.featuredItemNumbers.includes(item.itemNumber)
        );
        setFeatured(newFeatured);
        toast({
          title: "Suggestions applied!",
          description: "We've updated the featured items based on AI suggestions.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Uh oh!",
          description: "The AI couldn't suggest any items right now.",
        });
      }
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "An error occurred",
        description: "Failed to get AI suggestions. Please try again later.",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  if (featured.length === 0) {
    return null;
  }

  return (
    <div className="w-full mt-8">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold font-headline">Featured Items</h2>
        {/* This button would only be visible to the logged-in owner, but showing for demo */}
        <Button variant="ghost" size="sm" onClick={handleSuggestion} disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4 text-accent" />
          )}
          Suggest with AI
        </Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {featured.map(item => (
          <Card key={item.id} className="overflow-hidden group">
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="block">
              <div className="aspect-square relative">
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  data-ai-hint={item.imageHint}
                />
                 <div className="absolute top-2 left-2 bg-black/50 text-white rounded-full text-xs font-bold w-8 h-8 flex items-center justify-center">
                    #{item.itemNumber}
                </div>
              </div>
              <CardHeader>
                <CardTitle className="text-sm font-medium leading-tight truncate">{item.title}</CardTitle>
              </CardHeader>
            </a>
          </Card>
        ))}
      </div>
    </div>
  );
}
