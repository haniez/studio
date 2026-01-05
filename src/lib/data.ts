import { User } from '@/lib/types';
import { placeholderImages } from './placeholder-images.json';

const productImages = placeholderImages.filter(p => p.id.startsWith('product-'));
const userAvatar = placeholderImages.find(p => p.id === 'user-avatar-1');

export const mockUser: User = {
  id: 'user-1',
  username: 'acme',
  avatarUrl: userAvatar?.imageUrl || '',
  plan: 'pro',
  items: [
    {
      id: 'item-1',
      itemNumber: 1,
      title: 'Premium Wireless Headphones with Noise Cancellation',
      url: 'https://shopee.com/item1',
      platform: 'Shopee',
      status: 'active',
      isFeatured: true,
      imageUrl: productImages[0]?.imageUrl || '',
      imageHint: productImages[0]?.imageHint || '',
      clickThroughRate: 0.12,
    },
    {
      id: 'item-2',
      itemNumber: 2,
      title: 'NextGen Smartwatch with Heart Rate Monitor',
      url: 'https://lazada.com/item2',
      platform: 'Lazada',
      status: 'active',
      isFeatured: true,
      imageUrl: productImages[1]?.imageUrl || '',
      imageHint: productImages[1]?.imageHint || '',
      clickThroughRate: 0.08,
    },
    {
      id: 'item-3',
      itemNumber: 3,
      title: '4K Action Camera for Outdoor Adventures',
      url: 'https://shopee.com/item3',
      platform: 'Shopee',
      status: 'active',
      isFeatured: false,
      imageUrl: productImages[2]?.imageUrl || '',
      imageHint: productImages[2]?.imageHint || '',
    },
    {
      id: 'item-4',
      itemNumber: 4,
      title: 'Portable Bluetooth Speaker with Deep Bass',
      url: 'https://tiktok.com/item4',
      platform: 'TikTok Shop',
      status: 'archived',
      isFeatured: false,
      imageUrl: productImages[3]?.imageUrl || '',
      imageHint: productImages[3]?.imageHint || '',
    },
    {
      id: 'item-5',
      itemNumber: 5,
      title: 'Ergonomic Wireless Mouse for Professionals',
      url: 'https://lazada.com/item5',
      platform: 'Lazada',
      status: 'active',
      isFeatured: false,
      imageUrl: productImages[4]?.imageUrl || '',
      imageHint: productImages[4]?.imageHint || '',
      clickThroughRate: 0.15,
    },
  ],
};

export const allUsers: User[] = [mockUser];
