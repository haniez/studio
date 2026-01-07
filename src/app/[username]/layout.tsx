import Footer from '@/components/footer';
import { Logo } from '@/components/logo';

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
      <Footer />
    </div>
  );
}
