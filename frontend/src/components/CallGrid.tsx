"use client";

import { useCallStore } from "@/stores/callStore";
import { useAuthStore } from "@/stores/authStore";
import VideoTile from "./VideoTile";

export default function CallGrid() {
  const { localStream, peers, audioEnabled, videoEnabled } = useCallStore();
  const { user } = useAuthStore();

  const peerList = Array.from(peers.values());
  const total = peerList.length + 1; // +1 for self

  const cols =
    total <= 1 ? "grid-cols-1" :
    total <= 4 ? "grid-cols-2" :
    "grid-cols-3";

  return (
    <div className={`grid ${cols} gap-2 p-2 h-full`}>
      <VideoTile
        stream={localStream}
        label={`${user?.email ?? "You"} (you)`}
        muted
        audioEnabled={audioEnabled}
        videoEnabled={videoEnabled}
      />
      {peerList.map((peer) => (
        <VideoTile
          key={peer.socketId}
          stream={peer.stream}
          label={peer.email}
          audioEnabled={peer.audio}
          videoEnabled={peer.video}
        />
      ))}
    </div>
  );
}
