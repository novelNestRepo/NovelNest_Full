"use client";

import { useAuth } from "@/lib/hooks/useAuth";
import LandingView from "@/components/landing/LandingView";
import DashboardView from "@/components/dashboard/DashboardView";

export default function Home() {
  const { isAuthenticated } = useAuth();

  // The landing page shows while auth is still loading. AppLayout covers it
  // with a spinner for returning readers who have a saved session.
  return isAuthenticated ? <DashboardView /> : <LandingView />;
}
