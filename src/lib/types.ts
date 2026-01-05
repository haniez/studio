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
