"use client";

import { Socket } from "socket.io-client";

const ICE_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];

const MEDIA_CONSTRAINTS: MediaStreamConstraints = {
  video: { width: 1280, height: 720, frameRate: 30 },
  audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
};

type PeerStreamCallback = (socketId: string, stream: MediaStream) => void;
type PeerClosedCallback = (socketId: string) => void;

export class PeerManager {
  localStream: MediaStream | null = null;
  private peers = new Map<string, RTCPeerConnection>();
  private pendingCandidates = new Map<string, RTCIceCandidateInit[]>();
  private socket: Socket;
  onPeerStream: PeerStreamCallback = () => {};
  onPeerClosed: PeerClosedCallback = () => {};

  constructor(socket: Socket) {
    this.socket = socket;
  }

  async init(): Promise<MediaStream> {
    this.localStream = await navigator.mediaDevices.getUserMedia(MEDIA_CONSTRAINTS);
    return this.localStream;
  }

  async addPeer(socketId: string, isInitiator: boolean): Promise<void> {
    if (this.peers.has(socketId)) return;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.peers.set(socketId, pc);
    this.pendingCandidates.set(socketId, []);

    // Add all local tracks before creating offer (critical)
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.ontrack = (e) => {
      if (e.streams[0]) this.onPeerStream(socketId, e.streams[0]);
    };

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        this.socket.emit("signal:ice", { to: socketId, candidate: e.candidate });
      }
    };

    pc.onconnectionstatechange = () => {
      console.log(`[webrtc] ${socketId} state: ${pc.connectionState}`);
      if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
        this.removePeer(socketId);
        this.onPeerClosed(socketId);
      }
    };

    if (isInitiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.socket.emit("signal:offer", { to: socketId, sdp: pc.localDescription });
    }
  }

  async handleOffer(from: string, sdp: RTCSessionDescriptionInit): Promise<void> {
    if (!this.peers.has(from)) {
      await this.addPeer(from, false);
    }
    const pc = this.peers.get(from)!;
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    await this.flushPendingCandidates(from);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    this.socket.emit("signal:answer", { to: from, sdp: pc.localDescription });
  }

  async handleAnswer(from: string, sdp: RTCSessionDescriptionInit): Promise<void> {
    const pc = this.peers.get(from);
    if (!pc) return;
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    await this.flushPendingCandidates(from);
  }

  async handleIce(from: string, candidate: RTCIceCandidateInit): Promise<void> {
    const pc = this.peers.get(from);
    if (!pc) return;
    if (pc.remoteDescription) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } else {
      const pending = this.pendingCandidates.get(from) ?? [];
      pending.push(candidate);
      this.pendingCandidates.set(from, pending);
    }
  }

  private async flushPendingCandidates(socketId: string): Promise<void> {
    const pc = this.peers.get(socketId);
    if (!pc) return;
    const pending = this.pendingCandidates.get(socketId) ?? [];
    for (const candidate of pending) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
    this.pendingCandidates.set(socketId, []);
  }

  removePeer(socketId: string): void {
    const pc = this.peers.get(socketId);
    if (pc) {
      pc.close();
      this.peers.delete(socketId);
    }
    this.pendingCandidates.delete(socketId);
  }

  toggleAudio(): boolean {
    if (!this.localStream) return false;
    const track = this.localStream.getAudioTracks()[0];
    if (!track) return false;
    track.enabled = !track.enabled;
    return track.enabled;
  }

  toggleVideo(): boolean {
    if (!this.localStream) return false;
    const track = this.localStream.getVideoTracks()[0];
    if (!track) return false;
    track.enabled = !track.enabled;
    return track.enabled;
  }

  destroy(): void {
    for (const [id] of this.peers) this.removePeer(id);
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
  }
}
