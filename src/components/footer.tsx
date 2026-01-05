import { Logo } from "./logo";

export default function Footer() {
  return (
    <footer className="w-full border-t">
      <div className="container flex items-center justify-between h-16 px-4 md:px-6">
        <div className="flex items-center gap-2">
            <Logo className="h-5"/>
        </div>
        <p className="text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} LinkItem. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
