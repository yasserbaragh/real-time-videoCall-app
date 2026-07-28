const MAX_PEERS = 8;

export interface PeerInfo {
  socketId: string;
  userId: number;
  email: string;
  media: { audio: boolean; video: boolean };
}

interface Room {
  peers: Map<string, PeerInfo>;
}

const rooms = new Map<string, Room>();

export function getOrCreateRoom(roomId: string): Room {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, { peers: new Map() });
  }
  return rooms.get(roomId)!;
}

export function isFull(roomId: string): boolean {
  const room = rooms.get(roomId);
  return room ? room.peers.size >= MAX_PEERS : false;
}

export function addPeer(roomId: string, peer: PeerInfo): void {
  const room = getOrCreateRoom(roomId);
  room.peers.set(peer.socketId, peer);
}

export function removePeer(socketId: string, roomId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;
  room.peers.delete(socketId);
  if (room.peers.size === 0) {
    rooms.delete(roomId);
  }
}

export function getPeers(roomId: string): PeerInfo[] {
  const room = rooms.get(roomId);
  if (!room) return [];
  return Array.from(room.peers.values());
}

export function updateMedia(
  roomId: string,
  socketId: string,
  media: { audio: boolean; video: boolean }
): void {
  const room = rooms.get(roomId);
  if (!room) return;
  const peer = room.peers.get(socketId);
  if (peer) peer.media = media;
}

export function findRoomBySocket(socketId: string): string | undefined {
  for (const [roomId, room] of rooms.entries()) {
    if (room.peers.has(socketId)) return roomId;
  }
  return undefined;
}
