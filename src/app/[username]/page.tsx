import { notFound } from 'next/navigation';
import { allUsers } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ItemSearch from '@/components/public/item-search';
import FeaturedItems from '@/components/public/featured-items';
import Link from 'next/link';
import { Logo } from '@/components/logo';

type Props = {
  params: { username: string };
};

export default function UserPublicPage({ params }: Props) {
  const user = allUsers.find((u) => u.username === params.username);

  if (!user) {
    notFound();
  }

  return (
    <div className="relative flex flex-col items-center min-h-screen p-4 md:p-8">
      <main className="w-full max-w-2xl mx-auto flex-1 flex flex-col items-center pt-16">
        <header className="flex flex-col items-center text-center mb-8">
          <Avatar className="w-24 h-24 mb-4 border-4 border-card shadow-md">
            <AvatarImage src={user.avatarUrl} alt={user.username} />
            <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <h1 className="text-2xl font-bold font-headline">@{user.username}</h1>
        </header>
        
        <div className="w-full p-4 md:p-6 rounded-lg bg-card shadow-sm">
          <ItemSearch items={user.items} />
        </div>

        <FeaturedItems user={user} />
      </main>
      {user.plan === 'free' && (
        <div className="fixed bottom-4 right-4">
          <Link href="/" target="_blank" rel="noopener noreferrer">
             <div className="flex items-center gap-2 bg-card/80 backdrop-blur-sm px-3 py-2 rounded-lg shadow-sm border text-sm text-muted-foreground">
                Powered by <Logo className="h-4" />
             </div>
          </Link>
        </div>
      )}
    </div>
  );
}
