"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/hooks/useAuth";
import { NAV, NavItem, isActive, isStaff } from "./navigation";

const BAR = [NAV.home, NAV.books, NAV.playground, NAV.messages];
const DRAWER = [NAV.profile, NAV.history, NAV.bookmarks, NAV.community, NAV.voice];

const barItem = (active: boolean) =>
  cn(
    "flex flex-col items-center justify-center gap-1 w-16 h-14 text-[11px] font-medium cursor-pointer transition-colors",
    active ? "text-gold" : "text-[#cdb5a6]"
  );

export default function MobileNav() {
  const path = usePathname();
  const { user } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [path]);

  // Lock body scroll and allow Escape while the drawer is open
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const more = isStaff(user?.role) ? [NAV.admin, NAV.settings] : [NAV.settings];
  const inDrawer = [...DRAWER, ...more].some((item) => isActive(path, item));

  const drawerItem = (item: NavItem) => {
    const active = isActive(path, item);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setDrawerOpen(false)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-4 w-full p-4 rounded-xl transition-colors",
          active ? "bg-primary text-primary-foreground font-medium" : "hover:bg-secondary"
        )}
      >
        <item.icon size={22} aria-hidden />
        {item.label}
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label="Main"
        className="nest-leather fixed bottom-0 left-0 right-0 z-50 md:hidden flex items-center justify-around h-[calc(68px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] border-t border-gold/40"
        style={{ "--c": "#2a1a2e" } as React.CSSProperties}
      >
        {BAR.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={barItem(isActive(path, item))}
            aria-current={isActive(path, item) ? "page" : undefined}
          >
            <item.icon size={21} aria-hidden />
            {item.label}
          </Link>
        ))}
        <button
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          className={barItem(drawerOpen || inDrawer)}
        >
          <Menu size={21} aria-hidden />
          Menu
        </button>
      </nav>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-night/70 z-[60] md:hidden"
            />
            <motion.div
              role="dialog"
              aria-modal
              aria-label="Menu"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.4 }}
              className="fixed bottom-0 left-0 right-0 max-h-[85dvh] bg-card rounded-t-3xl z-[70] flex flex-col md:hidden shadow-2xl"
            >
              <div className="flex items-center justify-between p-5 border-b">
                <div className="flex items-center gap-3">
                  <Image src="/novelnest.png" width={44} height={36} alt="" />
                  <span className="font-serif text-xl">NovelNest</span>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="p-3 rounded-full bg-secondary cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="overflow-y-auto p-4 pb-8 space-y-1">
                {DRAWER.map(drawerItem)}
                <div className="h-px bg-border my-3" />
                {more.map(drawerItem)}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
