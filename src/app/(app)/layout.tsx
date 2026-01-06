'use client';

import Link from 'next/link';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Logo } from '@/components/logo';
import {
  LayoutDashboard,
  LogOut,
  Settings,
  CreditCard,
  Menu,
  ShoppingCart,
} from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import HydrationSafe from '@/components/hydration-safe';
import { useUser } from '@/firebase/auth/use-user';
import { useAuth, useFirestore } from '@/firebase';
import { useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';


function UserNav() {
  const { user, userProfile, isUserLoading } = useUser();
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();

  const handleLogout = () => {
    auth.signOut().then(() => {
      router.push('/login');
    });
  };

  useEffect(() => {
    // This effect will run when the user data is available.
    // It checks if the public username lookup document exists and creates it if not.
    // This is a "self-healing" mechanism for users created before the signup flow was fixed.
    const ensureUsernameDocExists = async () => {
      if (user && userProfile?.username) {
        const usernameRef = doc(db, 'usernames', userProfile.username.toLowerCase());
        const usernameSnap = await getDoc(usernameRef);
        if (!usernameSnap.exists()) {
          console.log(`[Data-Heal] Creating missing username document for: ${userProfile.username}`);
          try {
            await setDoc(usernameRef, { uid: user.uid });
          } catch (error) {
            console.error("Error creating missing username document:", error);
          }
        }
      }
    };
    
    ensureUsernameDocExists();

  }, [user, userProfile, db]);

  if (isUserLoading) {
    return <Skeleton className="h-10 w-10 rounded-full" />;
  }

  const userInitial =
    user?.displayName?.charAt(0).toUpperCase() ||
    user?.email?.charAt(0).toUpperCase() ||
    '?';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <div className="flex items-center gap-3 cursor-pointer">
           <Avatar className="h-9 w-9">
            <AvatarImage
              src={user?.photoURL || ''}
              alt={`@${user?.displayName || 'user'}`}
            />
            <AvatarFallback>{userInitial}</AvatarFallback>
          </Avatar>
           <div className="hidden sm:flex flex-col min-w-0">
              <span className="text-sm font-medium truncate">{user?.displayName || 'User'}</span>
              <span className="text-xs text-muted-foreground truncate">{user?.email}</span>
           </div>
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">
              {user?.displayName || 'User'}
            </p>
            <p className="text-xs leading-none text-muted-foreground">
              {/* This should be dynamic based on user plan */}
              Free Plan
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const NavLink = ({ href, children }: { href: string; children: React.ReactNode }) => {
  const pathname = usePathname();
  const isActive = pathname === href;
  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
        isActive && 'bg-muted text-primary'
      )}
    >
      {children}
    </Link>
  );
};


function MainNav() {
    return (
        <nav className="grid items-start gap-2 text-sm font-medium">
            <NavLink href="/dashboard">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </NavLink>
            <NavLink href="/products">
              <ShoppingCart className="h-4 w-4" />
              Products
            </NavLink>
            <NavLink href="/billing">
              <CreditCard className="h-4 w-4" />
              Billing
            </NavLink>
             <NavLink href="/settings">
              <Settings className="h-4 w-4" />
              Settings
            </NavLink>
        </nav>
    );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const getPageTitle = () => {
    if (pathname.startsWith('/dashboard')) return 'Dashboard';
    if (pathname.startsWith('/products')) return 'Products';
    if (pathname.startsWith('/billing')) return 'Billing';
    if (pathname.startsWith('/settings')) return 'Settings';
    return 'Dashboard';
  }

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-card md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <Logo className="h-6 w-6" />
              <span className="">LinkItem</span>
            </Link>
          </div>
          <div className="flex-1 py-4">
            <MainNav />
          </div>
          <div className="mt-auto p-4 border-t">
            <HydrationSafe>
              <UserNav />
            </HydrationSafe>
          </div>
        </div>
      </div>
      <div className="flex flex-col min-w-0">
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6 md:hidden">
         <HydrationSafe>
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0 md:hidden"
                >
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle navigation menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex flex-col p-0">
                <SheetHeader className="p-4 border-b">
                   <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                   <Link href="/" className="flex items-center gap-2 font-semibold">
                      <Logo className="h-6 w-6" />
                      <span className="">LinkItem</span>
                  </Link>
                </SheetHeader>
                 <div className="flex-1 py-4 px-2">
                  <MainNav />
                </div>
                <div className="mt-auto p-4 border-t">
                    <UserNav />
                </div>
              </SheetContent>
            </Sheet>
          </HydrationSafe>
           <div className="flex-1 text-center font-semibold">{getPageTitle()}</div>
            <div className='w-8'></div>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-muted/40">
          {children}
        </main>
      </div>
    </div>
  );
}
