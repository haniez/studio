import { Logo } from '@/components/logo';

function MinimalFooter() {
  return (
    <footer className="w-full py-4">
      <div className="container flex items-center justify-center px-4 md:px-6">
        <p className="text-xs text-muted-foreground">
          Powered by{' '}
          <a href="/" className="font-semibold hover:underline" target="_blank">
            LinkItem
          </a>
        </p>
      </div>
    </footer>
  );
}


export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="w-full border-b bg-background">
        <div className="container flex items-center h-14 px-4 md:px-6">
            <Logo className="h-6 w-auto" />
        </div>
      </header>
      <main className="flex-1 bg-muted/40">{children}</main>
      <MinimalFooter />
    </div>
  );
}
