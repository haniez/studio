export type Item = {
  id: string;
  itemNumber: number;
  title: string;
  url: string;
  platform: 'Shopee' | 'Lazada' | 'TikTok Shop' | 'Other';
  status: 'active' | 'archived';
  isFeatured: boolean;
  imageUrl: string;
  imageHint: string;
  clickThroughRate?: number;
};

export type UserPlan = 'free' | 'pro';

export type User = {
  id: string;
  username: string;
  avatarUrl: string;
  plan: UserPlan;
  items: Item[];
};
