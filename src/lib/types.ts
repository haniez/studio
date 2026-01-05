import {z} from 'genkit';

export type Item = {
  id: string;
  sellerId: string;
  itemNumber: number;
  title: string;
  finalUrl: string;
  platform: 'Shopee' | 'Lazada' | 'TikTok Shop' | 'Other';
  isActive: boolean;
  isFeatured: boolean;
  imageUrl?: string;
  imageHint?: string;
  clickThroughRate?: number;
  ctaLabel: string;
};

export type UserPlanId = 'free' | 'pro';

export type Plan = {
  id: UserPlanId;
  name: string;
  maxItems: number;
  maxFeaturedItems: number;
  removeBranding: boolean;
  price: number;
}

export type UserProfile = {
  id: string;
  username: string;
  email: string;
  displayName: string;
  planId: UserPlanId;
  stripeCustomerId?: string;
  avatarUrl?: string;
};

export type EventLog = {
  id: string;
  productId: string;
  userId: string;
  eventType: 'click';
  eventTime: Date;
}


// AI Flow related types
export type AddItemFormFetchedDetails = {
  productTitle: string;
  finalUrl: string;
  platform: Item['platform'];
  imageUrl: string;
  imageHint: string;
};

export const ExtractProductDetailsInputSchema = z.object({
  url: z.string().url(),
});
export type ExtractProductDetailsInput = z.infer<
  typeof ExtractProductDetailsInputSchema
>;

export const ExtractProductDetailsOutputSchema = z.object({
  productTitle: z.string().describe('The extracted title of the product.'),
  imageUrl: z
    .string()
    .url()
    .optional()
    .describe('The URL of the main product image.'),
  imageHint: z
    .string()
    .optional()
    .describe('A hint for the AI to find a similar image.'),
  finalUrl: z
    .string()
    .url()
    .describe('The final, resolved URL after any redirects.'),
});
export type ExtractProductDetailsOutput = z.infer<
  typeof ExtractProductDetailsOutputSchema
>;
