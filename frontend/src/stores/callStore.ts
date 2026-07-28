import { create } from "zustand";

export interface PeerEntry {
  socketId: string;
  userId: number;
  email: string;
  stream: MediaStream | null;
  audio: boolean;
  video: boolean;
}

interface CallState {
  localStream: MediaStream | null;
  peers: Map<string, PeerEntry>;
  audioEnabled: boolean;
  videoEnabled: boolean;
  roomFull: boolean;
  setLocalStream: (s: MediaStream) => void;
  addPeer: (peer: Omit<PeerEntry, "stream">) => void;
  removePeer: (socketId: string) => void;
  setPeerStream: (socketId: string, stream: MediaStream) => void;
  setPeerMedia: (socketId: string, audio: boolean, video: boolean) => void;
  setAudio: (v: boolean) => void;
  setVideo: (v: boolean) => void;
  setRoomFull: (v: boolean) => void;
  reset: () => void;
}

export const useCallStore = create<CallState>((set) => ({
  localStream: null,
  peers: new Map(),
  audioEnabled: true,
  videoEnabled: true,
  roomFull: false,

  setLocalStream: (s) => set({ localStream: s }),

  addPeer: (peer) =>
    set((state) => {
      const next = new Map(state.peers);
      next.set(peer.socketId, { ...peer, stream: null });
      return { peers: next };
    }),

  removePeer: (socketId) =>
    set((state) => {
      const next = new Map(state.peers);
      next.delete(socketId);
      return { peers: next };
    }),

  setPeerStream: (socketId, stream) =>
    set((state) => {
      const next = new Map(state.peers);
      const peer = next.get(socketId);
      if (peer) next.set(socketId, { ...peer, stream });
      return { peers: next };
    }),

  setPeerMedia: (socketId, audio, video) =>
    set((state) => {
      const next = new Map(state.peers);
      const peer = next.get(socketId);
      if (peer) next.set(socketId, { ...peer, audio, video });
      return { peers: next };
    }),

  setAudio: (v) => set({ audioEnabled: v }),
  setVideo: (v) => set({ videoEnabled: v }),
  setRoomFull: (v) => set({ roomFull: v }),

  reset: () => set({ localStream: null, peers: new Map(), audioEnabled: true, videoEnabled: true, roomFull: false }),
}));
