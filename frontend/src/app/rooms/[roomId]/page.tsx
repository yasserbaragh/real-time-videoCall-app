"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import { useCallStore } from "@/stores/callStore";
import { getSocket, disconnectSocket } from "@/lib/socket";
import { PeerManager } from "@/lib/webrtc";
import CallGrid from "@/components/CallGrid";
import CallControls from "@/components/CallControls";

interface Peer {
  socketId: string;
  userId: number;
  email: string;
  media: { audio: boolean; video: boolean };
}

export default function CallPage({ params }: { params: { roomId: string } }) {
  const { roomId } = params;
  const router = useRouter();
  const { token, hydrate } = useAuthStore();
  const {
    setLocalStream,
    addPeer,
    removePeer,
    setPeerStream,
    setPeerMedia,
    setRoomFull,
    reset,
    roomFull,
  } = useCallStore();

  const pmRef = useRef<PeerManager | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!token) {
      router.replace("/login");
      return;
    }

    let mounted = true;

    async function start() {
      const socket = getSocket(token!);
      const pm = new PeerManager(socket);
      pmRef.current = pm;

      pm.onPeerStream = (socketId, stream) => {
        if (mounted) setPeerStream(socketId, stream);
      };

      pm.onPeerClosed = (socketId) => {
        if (mounted) removePeer(socketId);
      };

      let localStream: MediaStream;
      try {
        localStream = await pm.init();
      } catch (err) {
        console.error("[call] getUserMedia failed:", err);
        alert("Camera/microphone access denied. Please allow permissions and reload.");
        return;
      }

      if (!mounted) {
        pm.destroy();
        return;
      }

      setLocalStream(localStream);

      socket.on("room:full", () => {
        if (mounted) setRoomFull(true);
      });

      socket.on("room:peers", ({ peers }: { peers: Peer[] }) => {
        if (!mounted) return;
        for (const peer of peers) {
          addPeer({ socketId: peer.socketId, userId: peer.userId, email: peer.email, audio: peer.media.audio, video: peer.media.video });
          // Tie-break: our socketId < peer's socketId → we initiate
          const weInitiate = socket.id! < peer.socketId;
          pm.addPeer(peer.socketId, weInitiate);
        }
      });

      socket.on("peer:joined", (peer: Peer) => {
        if (!mounted) return;
        addPeer({ socketId: peer.socketId, userId: peer.userId, email: peer.email, audio: peer.media.audio, video: peer.media.video });
        // Tie-break: our socketId < peer's socketId → we initiate
        const weInitiate = socket.id! < peer.socketId;
        pm.addPeer(peer.socketId, weInitiate);
      });

      socket.on("peer:left", ({ socketId }: { socketId: string }) => {
        if (!mounted) return;
        pm.removePeer(socketId);
        removePeer(socketId);
      });

      socket.on("peer:media", ({ socketId, audio, video }: { socketId: string; audio: boolean; video: boolean }) => {
        if (mounted) setPeerMedia(socketId, audio, video);
      });

      socket.on("signal:offer", ({ from, sdp }: { from: string; sdp: RTCSessionDescriptionInit }) => {
        if (mounted) pm.handleOffer(from, sdp);
      });

      socket.on("signal:answer", ({ from, sdp }: { from: string; sdp: RTCSessionDescriptionInit }) => {
        if (mounted) pm.handleAnswer(from, sdp);
      });

      socket.on("signal:ice", ({ from, candidate }: { from: string; candidate: RTCIceCandidateInit }) => {
        if (mounted) pm.handleIce(from, candidate);
      });

      socket.emit("room:join", { roomId });
    }

    start().catch(console.error);

    return () => {
      mounted = false;
      const socket = getSocket(token!);
      socket.emit("room:leave", {});
      socket.off("room:full");
      socket.off("room:peers");
      socket.off("peer:joined");
      socket.off("peer:left");
      socket.off("peer:media");
      socket.off("signal:offer");
      socket.off("signal:answer");
      socket.off("signal:ice");
      pmRef.current?.destroy();
      pmRef.current = null;
      disconnectSocket();
      reset();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, roomId]);

  if (roomFull) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-xl font-semibold text-red-400">Room is full (max 8 participants)</p>
          <button
            onClick={() => router.push("/rooms")}
            className="rounded-lg bg-indigo-600 px-6 py-2 hover:bg-indigo-500"
          >
            Back to Rooms
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 overflow-hidden">
        <CallGrid />
      </div>
      <CallControls
        roomId={roomId}
        peerManager={pmRef.current}
        onLeave={() => router.push("/rooms")}
      />
    </div>
  );
}
