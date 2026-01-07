export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40">
      <main className="flex-1">{children}</main>
      <footer className="py-4 text-center text-xs text-muted-foreground">
        Powered by Linkitem
      </footer>
    </div>
  );
}
