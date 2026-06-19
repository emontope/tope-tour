"use client";

import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useAppStore } from "@/lib/store";

/**
 * Socket.io real-time hook.
 * Connects to the realtime mini-service on port 3001 via the Caddy gateway.
 *
 * Events:
 * - tournament_created: new tournament added by admin → refetch tournaments
 * - match_updated: admin entered match results → refetch history/matches
 * - leaderboard_updated: scores changed → refetch leaderboard
 *
 * Usage:
 * const { connected } = useSocket({
 *   onTournamentCreated: () => refetchTournaments(),
 *   onLeaderboardUpdated: () => refetchLeaderboard(),
 *   onMatchUpdated: (data) => console.log(data),
 * });
 */
export function useSocket(callbacks?: {
  onTournamentCreated?: (data: any) => void;
  onMatchUpdated?: (data: any) => void;
  onLeaderboardUpdated?: (data: any) => void;
}) {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  // Keep latest callbacks in a ref so we don't re-connect on every render
  const cbRef = useRef(callbacks);

  // Update ref in effect (not during render) to satisfy react-hooks/refs rule
  useEffect(() => {
    cbRef.current = callbacks;
  });
    // Connect via Caddy gateway with XTransformPort=3001
    const socket = io("/?XTransformPort=3001", {
      path: "/",
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("tournament_created", (data: any) => {
      cbRef.current?.onTournamentCreated?.(data);
    });

    socket.on("match_updated", (data: any) => {
      cbRef.current?.onMatchUpdated?.(data);
    });

    socket.on("leaderboard_updated", (data: any) => {
      cbRef.current?.onLeaderboardUpdated?.(data);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []); // connect once on mount

  return { connected };
}
