import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "../supabase";

/** Everyone talks to everyone directly, so big rooms would strain slow connections. */
export const ROOM_LIMIT = 8;
const LOBBY = "voice-lobby";

export interface Talker {
  id: string;
  name: string;
  muted: boolean;
  connected: boolean;
}

type Presence = { name: string; muted: boolean };
type Signal = { from: string; to: string; description: RTCSessionDescriptionInit };
type Peer = { connection: RTCPeerConnection; audio: HTMLAudioElement };

const micProblem = (error: unknown) => {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return "Your browser is blocking the microphone. Allow it for this site, then try again.";
  if (name === "NotFoundError") return "We couldn’t find a microphone on this device.";
  return "We couldn’t start your microphone. Close other apps that use it, then try again.";
};

/** Resolves once the connection knows its own addresses, so one message carries them all. */
const gathered = (connection: RTCPeerConnection) =>
  new Promise<void>((resolve) => {
    if (connection.iceGatheringState === "complete") return resolve();
    const timer = setTimeout(resolve, 2500);
    connection.addEventListener("icegatheringstatechange", () => {
      if (connection.iceGatheringState !== "complete") return;
      clearTimeout(timer);
      resolve();
    });
  });

/** Joins a voice room: Supabase Realtime introduces people, then sound flows directly between browsers. */
export function useVoiceRoom(roomId: string, name: string) {
  const [status, setStatus] = useState<"out" | "joining" | "in">("out");
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [talkers, setTalkers] = useState<Talker[]>([]);
  const session = useRef<{ leave: () => void; mute: (muted: boolean) => void } | null>(null);

  const leave = useCallback(() => {
    session.current?.leave();
    session.current = null;
    setStatus("out");
    setTalkers([]);
    setMuted(false);
  }, []);
  useEffect(() => leave, [leave, roomId]);

  const join = useCallback(async () => {
    if (session.current) return;
    setError(null);
    setStatus("joining");
    const me = crypto.randomUUID();
    const peers = new Map<string, Peer>();
    let room: RealtimeChannel | null = null;
    let lobby: RealtimeChannel | null = null;
    let microphone: MediaStream | null = null;
    let over = false;
    let present: Record<string, Presence[]> = {};

    const drop = (id: string) => {
      const peer = peers.get(id);
      if (!peer) return;
      peers.delete(id);
      peer.connection.close();
      peer.audio.srcObject = null;
    };
    const mine = {
      leave: () => {
        over = true;
        [...peers.keys()].forEach(drop);
        microphone?.getTracks().forEach((track) => track.stop());
        if (room) supabase.removeChannel(room);
        if (lobby) supabase.removeChannel(lobby);
      },
      mute: (value: boolean) => {
        microphone?.getAudioTracks().forEach((track) => { track.enabled = !value; });
        room?.track({ name, muted: value });
      },
    };
    session.current = mine;
    const fail = (message: string) => {
      if (session.current !== mine) return;
      leave();
      setError(message);
    };

    try {
      microphone = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (problem) {
      return fail(micProblem(problem));
    }
    if (over) return microphone.getTracks().forEach((track) => track.stop());

    const show = () => {
      if (over) return;
      setTalkers(Object.entries(present).map(([id, versions]) => ({ ...versions[versions.length - 1], id })).map(({ id, name: theirName, muted: isMuted }) => ({
        id,
        name: id === me ? "You" : theirName,
        muted: isMuted,
        connected: id === me || peers.get(id)?.connection.connectionState === "connected",
      })).sort((a, b) => Number(b.id === me) - Number(a.id === me) || a.name.localeCompare(b.name)));
    };
    const send = async (to: string, connection: RTCPeerConnection) => {
      await gathered(connection);
      if (over || peers.get(to)?.connection !== connection || !connection.localDescription) return;
      room?.send({ type: "broadcast", event: "signal", payload: { from: me, to, description: connection.localDescription.toJSON() } satisfies Signal });
    };
    const call = async (id: string) => {
      const { connection } = meet(id);
      await connection.setLocalDescription(await connection.createOffer());
      await send(id, connection);
    };
    const meet = (id: string): Peer => {
      drop(id);
      const connection = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
      const audio = new Audio();
      audio.autoplay = true;
      microphone!.getTracks().forEach((track) => connection.addTrack(track, microphone!));
      connection.ontrack = ({ streams }) => {
        audio.srcObject = streams[0];
        audio.play().catch(() => {});
      };
      connection.onconnectionstatechange = () => {
        show();
        // Of each pair, only the one that called calls again.
        if (connection.connectionState === "failed" && peers.get(id)?.connection === connection && me < id && present[id]) {
          setTimeout(() => { if (!over && peers.get(id)?.connection === connection && present[id]) call(id).catch(console.error); }, 2000);
        }
      };
      const peer = { connection, audio };
      peers.set(id, peer);
      return peer;
    };

    room = supabase.channel(`voice:${roomId}`, { config: { presence: { key: me } } });
    room
      .on("presence", { event: "sync" }, () => {
        if (over) return;
        present = room!.presenceState<Presence>() as unknown as Record<string, Presence[]>;
        if (!present[me]) return;
        for (const id of peers.keys()) if (!present[id]) drop(id);
        for (const id of Object.keys(present)) if (me < id && !peers.has(id)) call(id).catch(console.error);
        show();
      })
      .on("broadcast", { event: "signal" }, async ({ payload }) => {
        const { from, to, description } = payload as Signal;
        if (over || to !== me) return;
        try {
          if (description.type === "offer") {
            const { connection } = meet(from);
            await connection.setRemoteDescription(description);
            await connection.setLocalDescription(await connection.createAnswer());
            await send(from, connection);
          } else {
            const connection = peers.get(from)?.connection;
            if (connection?.signalingState === "have-local-offer") await connection.setRemoteDescription(description);
          }
        } catch (problem) {
          console.error("Voice connection error:", problem);
        }
      })
      .subscribe(async (state) => {
        if (over) return;
        if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          return fail("We couldn’t reach the room. Check your connection and try again.");
        }
        if (state !== "SUBSCRIBED") return;
        if (Object.keys(room!.presenceState()).filter((id) => id !== me).length >= ROOM_LIMIT) return fail("This room is full right now.");
        const enabled = microphone!.getAudioTracks()[0]?.enabled ?? true;
        await room!.track({ name, muted: !enabled });
        if (over) return;
        setStatus("in");
        lobby ??= supabase.channel(LOBBY, { config: { presence: { key: me } } })
          .on("presence", { event: "sync" }, () => {})
          .subscribe((lobbyState) => { if (lobbyState === "SUBSCRIBED") lobby?.track({ room: roomId }); });
      });
  }, [leave, name, roomId]);

  const toggleMute = () => {
    session.current?.mute(!muted);
    setMuted(!muted);
  };

  return { status, error, muted, talkers, join, leave, toggleMute };
}

/** How many people are talking in each room right now. */
export function useRoomCounts(enabled: boolean) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!enabled) return;
    const lobby = supabase.channel(LOBBY);
    lobby
      .on("presence", { event: "sync" }, () => {
        const next: Record<string, number> = {};
        for (const [person] of Object.values(lobby.presenceState<{ room: string }>())) next[person.room] = (next[person.room] ?? 0) + 1;
        setCounts(next);
      })
      .subscribe();
    return () => { supabase.removeChannel(lobby); };
  }, [enabled]);
  return counts;
}
