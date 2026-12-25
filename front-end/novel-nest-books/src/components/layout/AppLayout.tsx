'use client';

import React from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import Sidebar from '@/components/custom/Sidebar';
import MobileNav from '@/components/custom/MobileNav';
import Header from '@/components/custom/Header';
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
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Define routes that are explicitly unauthenticated (login/register/check-email)
  const isAuthRoute = ['/login', '/register', '/check-email', '/confirm-email'].includes(pathname);

  // If authenticated and not on an auth route, show Sidebar & Header
  if (isAuthenticated && !isAuthRoute) {
    return (
      <>
        <Sidebar />
        <MobileNav />
        <main className="md:ml-24 flex flex-col py-4 px-4 md:px-8 pb-24 md:pb-4 *:w-full h-screen overflow-x-hidden">
          <Header />
          <div key={pathname} className="animate-in fade-in zoom-in duration-500 flex-1">
            {children}
          </div>
        </main>
      </>
    );
  }

  // Unauthenticated layout (Full screen, no sidebar)
  return (
    <main className="w-full min-h-screen">
      {children}
    </main>
  );
}
