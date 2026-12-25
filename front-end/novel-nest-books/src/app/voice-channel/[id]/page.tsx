"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Mic, MicOff, PhoneOff } from "lucide-react";
import PageLoader from "@/components/custom/PageLoader";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/lib/hooks/useAuth";
import { useVoiceRoom } from "@/lib/hooks/useVoiceRoom";

export default function VoiceRoom() {
  const { id } = useParams<{ id: string }>();
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const { data: room, isLoading } = useQuery({
    queryKey: ["voice-channel", id],
    queryFn: () => apiClient.getVoiceChannel(id),
    enabled: !!user,
  });
  const { status, error, muted, talkers, join, leave, toggleMute } = useVoiceRoom(id, user?.name || "A reader");

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  if (authLoading || !user || isLoading) return <PageLoader />;

  const back = (
    <Button variant="ghost" className="-ml-4 text-muted-foreground" asChild>
      <Link href="/voice-channels"><ArrowLeft aria-hidden /> All rooms</Link>
    </Button>
  );
  if (!room) return <>{back}<p className="py-20 text-center text-lg text-muted-foreground">We can&rsquo;t find that room.</p></>;

  return (
    <>
      {back}
      <section className="mt-4 grid justify-items-center gap-6 rounded-2xl bg-night px-6 py-12 text-center text-[#f3e3c8]">
        <div>
          <h1 className="text-4xl text-gold [overflow-wrap:anywhere]" dir="auto">{room.name}</h1>
          {room.description && <p className="mt-2 [overflow-wrap:anywhere]" dir="auto">{room.description}</p>}
        </div>

        {status === "in" ? (
          <>
            <ul className="flex flex-wrap justify-center gap-6" aria-label="In the room">
              {talkers.map((talker) => (
                <li key={talker.id} className="grid w-28 justify-items-center gap-2">
                  <span className={`relative grid size-20 place-items-center rounded-full bg-primary font-serif text-3xl text-gold uppercase ring-2 transition-opacity ${talker.connected ? "ring-gold" : "opacity-60 ring-transparent"}`}>
                    {(talker.name === "You" ? user.name : talker.name)?.[0] ?? "R"}
                    {talker.muted && (
                      <span className="absolute -bottom-1 -right-1 rounded-full bg-[#fbf5e8] p-1.5 text-destructive"><MicOff className="size-4" aria-label="Muted" /></span>
                    )}
                  </span>
                  <span className="w-full truncate" dir="auto">{talker.name}</span>
                  {!talker.connected && <span className="text-xs">Connecting...</span>}
                </li>
              ))}
            </ul>
            {talkers.length === 1 && <p>You&rsquo;re the first one here. Leave this open and others can join you.</p>}
            <div className="flex flex-wrap justify-center gap-3">
              <Button size="lg" className="bg-[#fbf5e8] text-foreground hover:bg-gold hover:text-foreground" onClick={toggleMute} aria-pressed={muted}>
                {muted ? <MicOff aria-hidden /> : <Mic aria-hidden />} {muted ? "Unmute" : "Mute"}
              </Button>
              <Button size="lg" variant="destructive" onClick={leave}><PhoneOff aria-hidden /> Leave</Button>
            </div>
          </>
        ) : (
          <>
            <p className="max-w-md">Your browser will ask to use your microphone. You can mute yourself at any time.</p>
            <Button size="lg" className="bg-gold text-foreground hover:bg-[#f3d59a]" onClick={join} disabled={status === "joining"}>
              <Mic aria-hidden /> {status === "joining" ? "Joining..." : "Join the conversation"}
            </Button>
          </>
        )}
        {error && <p role="alert" className="max-w-md rounded-lg bg-[#fbf5e8] px-4 py-3 text-destructive">{error}</p>}
      </section>
    </>
  );
}
