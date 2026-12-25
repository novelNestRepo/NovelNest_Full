"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import { NAV, NavItem, isActive, isStaff } from "./navigation";

const MAIN = [
  NAV.home,
  NAV.books,
  NAV.history,
  NAV.bookmarks,
  NAV.community,
  NAV.playground,
  NAV.messages,
  NAV.profile,
];

export default function Sidebar() {
  const path = usePathname();
  const { user } = useAuth();

  const tab = (item: NavItem) => (
    <Link
      key={item.href}
      href={item.href}
      className="nest-tab"
      aria-current={isActive(path, item) ? "page" : undefined}
    >
      <item.icon aria-hidden />
      {item.label}
    </Link>
  );

  return (
    <nav
      aria-label="Main"
      className="nest-leather nest-spine fixed left-0 top-0 bottom-0 z-40 w-24 hidden md:flex flex-col items-center py-5 overflow-y-auto"
    >
      <Link href="/" className="nest-owl shrink-0 mb-5" aria-label="NovelNest home">
        <Image src="/novelnest.png" width={155} height={125} alt="" />
      </Link>
      <div className="w-full flex-1">{MAIN.map(tab)}</div>
      <div className="w-full pt-3">
        {isStaff(user?.role) && tab(NAV.admin)}
        {tab(NAV.settings)}
      </div>
    </nav>
  );
}
