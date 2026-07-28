"use client";

import { useEffect, useRef } from "react";

interface VideoTileProps {
  stream: MediaStream | null;
  label: string;
  muted?: boolean;
  audioEnabled?: boolean;
  videoEnabled?: boolean;
}

export default function VideoTile({ stream, label, muted = false, audioEnabled = true, videoEnabled = true }: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = stream;
    if (stream) {
      el.play().catch(() => {
        // Autoplay blocked — user needs to interact
      });
    }
  }, [stream]);

  return (
    <div className="relative bg-gray-800 rounded-xl overflow-hidden flex items-center justify-center aspect-video">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className="w-full h-full object-cover"
      />
      {!videoEnabled && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-700">
          <span className="text-4xl">📷</span>
        </div>
      )}
      <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/50 rounded px-2 py-0.5">
        <span className="text-xs text-white truncate max-w-[120px]">{label}</span>
        {!audioEnabled && <span className="text-xs">🔇</span>}
      </div>
    </div>
  );
}
