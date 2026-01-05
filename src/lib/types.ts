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

export type UserPlan = 'free' | 'pro';

export type User = {
  id: string;
  username: string;
  avatarUrl: string;
  plan: UserPlan;
  items: Item[];
};
