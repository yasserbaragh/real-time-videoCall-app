"use client";

import { useCallStore } from "@/stores/callStore";
import { PeerManager } from "@/lib/webrtc";
import { getSocket } from "@/lib/socket";
import { useAuthStore } from "@/stores/authStore";

interface CallControlsProps {
  roomId: string;
  peerManager: PeerManager | null;
  onLeave: () => void;
}

export default function CallControls({ roomId, peerManager, onLeave }: CallControlsProps) {
  const { audioEnabled, videoEnabled, setAudio, setVideo } = useCallStore();
  const { token } = useAuthStore();

  function toggleAudio() {
    if (!peerManager) return;
    const enabled = peerManager.toggleAudio();
    setAudio(enabled);
    if (token) {
      const socket = getSocket(token);
      socket.emit("media:state", { audio: enabled, video: videoEnabled });
    }
  }

  function toggleVideo() {
    if (!peerManager) return;
    const enabled = peerManager.toggleVideo();
    setVideo(enabled);
    if (token) {
      const socket = getSocket(token);
      socket.emit("media:state", { audio: audioEnabled, video: enabled });
    }
  }

  function handleLeave() {
    if (token) {
      const socket = getSocket(token);
      socket.emit("room:leave", {});
    }
    onLeave();
  }

  return (
    <div className="flex items-center justify-center gap-4 py-4 bg-gray-950 border-t border-gray-800">
      <button
        onClick={toggleAudio}
        className={`rounded-full w-12 h-12 flex items-center justify-center text-xl font-bold transition-colors ${
          audioEnabled ? "bg-gray-700 hover:bg-gray-600" : "bg-red-600 hover:bg-red-500"
        }`}
        title={audioEnabled ? "Mute" : "Unmute"}
      >
        {audioEnabled ? "🎙" : "🔇"}
      </button>

      <button
        onClick={toggleVideo}
        className={`rounded-full w-12 h-12 flex items-center justify-center text-xl transition-colors ${
          videoEnabled ? "bg-gray-700 hover:bg-gray-600" : "bg-red-600 hover:bg-red-500"
        }`}
        title={videoEnabled ? "Turn camera off" : "Turn camera on"}
      >
        {videoEnabled ? "📹" : "📷"}
      </button>

      <button
        onClick={handleLeave}
        className="rounded-full w-12 h-12 flex items-center justify-center bg-red-700 hover:bg-red-600 text-xl"
        title="Leave call"
      >
        📴
      </button>

      <span className="text-xs text-gray-500 absolute right-4">{roomId}</span>
    </div>
  );
}
