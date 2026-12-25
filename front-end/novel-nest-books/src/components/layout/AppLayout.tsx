'use client';

import React from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import Sidebar from '@/components/custom/Sidebar';
import MobileNav from '@/components/custom/MobileNav';
import Header from '@/components/custom/Header';
import { isFullScreenPath } from '@/components/custom/navigation';
import PageLoader from '@/components/custom/PageLoader';
import { Button } from '@/components/ui/button';
import { BookOpen } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** True when Supabase has a session saved in this browser. */
function hasSavedSession() {
  try {
    return Object.keys(localStorage).some((key) => /^sb-.+-auth-token$/.test(key));
  } catch {
    return false;
  }
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const pathname = usePathname();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // During SSR and the very first client hydration pass, we must match exactly what the server rendered.
  // The server always renders the unauthenticated layout because it doesn't have local storage auth state.
  if (!mounted) {
    return (
      <main className="w-full min-h-screen">
        {children}
      </main>
    );
  }

  // Show spinner only after mounting if we are still fetching auth state.
  // New visitors keep the landing page, so it never flashes or restarts.
  if (isLoading && (pathname !== '/' || hasSavedSession())) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <PageLoader />
      </div>
    );
  }

  // Define routes that are explicitly unauthenticated (sign in, sign up and email confirmation)
  const isAuthRoute = ['/login', '/register', '/check-email', '/confirm-email', '/welcome'].includes(pathname);

  if (isFullScreenPath(pathname)) return <main>{children}</main>;

  // If authenticated and not on an auth route, show Sidebar & Header
  if (isAuthenticated && !isAuthRoute) {
    return (
      <>
        <Sidebar />
        <MobileNav />
        <main className="md:ml-24 flex flex-col pt-4 px-4 md:px-10 pb-28 md:pb-10 *:w-full *:max-w-[1360px] *:mx-auto h-dvh overflow-x-hidden">
          <Header />
          <div key={pathname} className="nest-page flex-1">
            {children}
          </div>
        </main>
      </>
    );
  }

  // The landing and auth pages bring their own full-screen layout.
  // Any other page a visitor can open gets a simple header.
  if (pathname !== '/' && !isAuthRoute) {
    return (
      <main className="w-full max-w-[1360px] mx-auto min-h-screen px-4 md:px-10 pb-12">
        <header className="flex items-center gap-2 py-5">
          <Link href="/" className="mr-auto inline-flex items-center gap-2 font-serif text-xl">
            <BookOpen className="w-6 h-6 max-[350px]:hidden" aria-hidden /> NovelNest
          </Link>
          <Button variant="ghost" className="px-2 sm:px-4" asChild><Link href="/login">Sign in</Link></Button>
          <Button className="px-3 sm:px-4" asChild><Link href="/register">Get started</Link></Button>
        </header>
        <div className="nest-page">{children}</div>
      </main>
    );
  }

  return (
    <main className="w-full min-h-screen">
      {children}
    </main>
  );
}
