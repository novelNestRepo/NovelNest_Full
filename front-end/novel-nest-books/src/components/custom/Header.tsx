"use client";

import { Bell, LogOut, Search } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();

  const router = useRouter();

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const query = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    router.push(query ? `/books?q=${encodeURIComponent(query)}` : "/books");
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <header className="flex items-center justify-between gap-3 mb-6 md:mb-8">
      <form role="search" onSubmit={handleSearch} className="relative flex-1 max-w-[360px]">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden />
        <input
          type="search"
          name="q"
          aria-label="Search books"
          placeholder="Search books"
          className="w-full h-11 bg-card border border-border rounded-full pl-11 pr-4 text-sm placeholder:text-muted-foreground outline-none transition-shadow focus:ring-[3px] focus:ring-ring/40"
        />
      </form>

      <div className="flex items-center gap-2 md:gap-4">
        <Link
          href="/voice-channels"
          className="hidden sm:block text-sm font-medium text-primary hover:underline underline-offset-4 me-1"
        >
          Voice Channels
        </Link>
        <button aria-label="Notifications" className="p-2.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer">
          <Bell size={20} />
        </button>

        {isAuthenticated ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              asChild
              className="hover:bg-secondary p-1.5 md:pl-4 rounded-full transition-all duration-100"
            >
              <div className="flex items-center gap-2 cursor-pointer">
                <span className="hidden sm:block text-sm font-medium max-w-40 truncate">{user?.name || user?.email}</span>
                <Avatar className="h-8 w-8 md:h-10 md:w-10">
                  <AvatarImage className="object-cover" src={user?.avatarUrl || `https://avatar.vercel.sh/${user?.email}`} />
                  <AvatarFallback className="uppercase">
                    {user?.name?.substring(0, 2) || user?.email?.substring(0, 2)}
                  </AvatarFallback>
                </Avatar>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="w-full">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer" asChild>
                <Link href="/profile">Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" asChild>
                <Link href="/settings">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive cursor-pointer" onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild>
              <Link href="/register">Register</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
