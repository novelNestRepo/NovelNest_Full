"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Mic, Plus } from "lucide-react";
import { toast } from "sonner";
import PageLoader from "@/components/custom/PageLoader";
import PageTitle from "@/components/custom/PageTitle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/lib/hooks/useAuth";
import { useRoomCounts } from "@/lib/hooks/useVoiceRoom";

export default function VoiceRooms() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const { data: rooms, isLoading, isError, refetch } = useQuery({
    queryKey: ["voice-channels"],
    queryFn: () => apiClient.getVoiceChannels(),
    enabled: !!user,
  });
  const counts = useRoomCounts(!!user);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  const create = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const room = await apiClient.createVoiceChannel({
        name: String(form.get("name")),
        description: String(form.get("description")),
      });
      router.push(`/voice-channel/${room.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn’t open that room.");
      setSaving(false);
    }
  };

  if (authLoading || !user || isLoading) return <PageLoader />;

  return (
    <>
      <PageTitle title="Voice rooms" icon={<Mic />} room="community" note="Pull up a chair and talk about what you’re reading." />

      {creating ? (
        <form onSubmit={create} className="mb-8 grid gap-4 rounded-2xl border bg-card p-6 sm:grid-cols-2">
          <Input name="name" aria-label="Room name" placeholder="Room name" maxLength={60} required autoFocus />
          <Input name="description" aria-label="What is it about?" placeholder="What is it about? (optional)" maxLength={200} />
          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>{saving ? "Opening..." : "Open the room"}</Button>
            <Button type="button" variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <Button className="mb-8" onClick={() => setCreating(true)}><Plus aria-hidden /> New room</Button>
      )}

      {isError ? (
        <div className="grid justify-items-center gap-4 py-16">
          <p className="text-lg text-muted-foreground">We couldn&rsquo;t load the rooms.</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      ) : rooms?.length ? (
        <ul className="nest-stagger grid gap-4 md:grid-cols-2">
          {rooms.map((room) => (
            <li key={room.id} className="flex items-center gap-4 rounded-2xl border bg-card p-6">
              <div className="min-w-0 flex-1">
                <h2 className="text-2xl [overflow-wrap:anywhere]" dir="auto">{room.name}</h2>
                {room.description && <p className="text-muted-foreground [overflow-wrap:anywhere]" dir="auto">{room.description}</p>}
                <p className={`mt-2 text-sm ${counts[room.id] ? "font-semibold text-success" : "text-muted-foreground"}`}>
                  {counts[room.id] ? `${counts[room.id]} talking now` : "Empty"}
                </p>
              </div>
              <Button asChild><Link href={`/voice-channel/${room.id}`}>Enter</Link></Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-16 text-center text-lg text-muted-foreground">No rooms yet. Open the first one.</p>
      )}
    </>
  );
}
