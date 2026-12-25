import {
  BookOpen,
  Bookmark,
  Clock,
  Gamepad2,
  Home,
  MessageSquare,
  Mic,
  Settings,
  ShieldAlert,
  UserRound,
  Users,
} from "lucide-react";

export const NAV = {
  home: { label: "Home", href: "/", icon: Home },
  books: { label: "Books", href: "/books", icon: BookOpen },
  history: { label: "History", href: "/history", icon: Clock },
  bookmarks: { label: "Bookmarks", href: "/bookmarks", icon: Bookmark },
  community: { label: "Community", href: "/community", icon: Users },
  playground: { label: "Play", href: "/playground", icon: Gamepad2 },
  messages: { label: "Messages", href: "/messages", icon: MessageSquare },
  voice: { label: "Voice rooms", href: "/voice-channels", icon: Mic },
  profile: { label: "Profile", href: "/profile", icon: UserRound },
  admin: { label: "Admin", href: "/admin", icon: ShieldAlert },
  settings: { label: "Settings", href: "/settings", icon: Settings },
};

export type NavItem = (typeof NAV)[keyof typeof NAV];

export const isActive = (path: string, { href }: NavItem) =>
  href === "/" ? path === "/" : path.startsWith(href);

/** An open book and the atlas get the whole screen, without menus or the chat button. */
export const isFullScreenPath = (path: string) => /^\/(books\/[^/]+\/read|playground\/atlas)$/.test(path);

export const isStaff = (role?: string) => role === "admin" || role === "owner";
