"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

/** The latest from the community feed. */
export default function ReaderFriends() {
  const { data: posts } = useQuery({
    queryKey: ["posts"],
    queryFn: () => apiClient.getPosts() as Promise<any[]>,
  });

  return (
    <section>
      <h2 className="text-2xl mb-5">Around the table</h2>
      <div className="space-y-5">
        {posts?.slice(0, 3).map((post) => (
          <div key={post.id} className="flex gap-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={post.user?.avatarUrl} alt="" className="object-cover" />
              <AvatarFallback className="bg-primary text-gold uppercase">{post.user?.name?.[0] || "R"}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold mb-1">{post.user?.name || "A reader"}</p>
              <p className="bg-card border rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-relaxed line-clamp-4" dir="auto">
                {post.content}
              </p>
            </div>
          </div>
        ))}
        {!posts?.length && (
          <p className="text-muted-foreground">It&rsquo;s quiet in here. Say what you&rsquo;re reading and someone will pull up a chair.</p>
        )}
      </div>
      <Button variant="outline" className="w-full mt-6" asChild>
        <Link href="/community">Join the conversation</Link>
      </Button>
    </section>
  );
}
