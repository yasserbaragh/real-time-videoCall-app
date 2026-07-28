import { Namespace, Socket } from "socket.io";
import { EVENTS } from "./events";
import {
  addPeer,
  removePeer,
  getPeers,
  isFull,
  updateMedia,
  findRoomBySocket,
} from "./rooms";

interface SocketUser {
  id: number;
  email: string;
}

interface AuthSocket extends Socket {
  data: { user: SocketUser };
}

export function registerGateway(rtc: Namespace): void {
  rtc.on("connection", (rawSocket: Socket) => {
    const socket = rawSocket as AuthSocket;
    console.log(`[rtc] connected: ${socket.id} (user=${socket.data.user.email})`);

    socket.on(EVENTS.ROOM_JOIN, ({ roomId }: { roomId: string }) => {
      if (!roomId || typeof roomId !== "string") return;

      if (isFull(roomId)) {
        socket.emit(EVENTS.ROOM_FULL, {});
        return;
      }

      const peer = {
        socketId: socket.id,
        userId: socket.data.user.id,
        email: socket.data.user.email,
        media: { audio: true, video: true },
      };

      socket.join(roomId);
      const existingPeers = getPeers(roomId);
      addPeer(roomId, peer);

      // Send existing peers list to the new joiner
      socket.emit(EVENTS.ROOM_PEERS, { peers: existingPeers });

      // Notify existing peers about the new joiner
      socket.to(roomId).emit(EVENTS.PEER_JOINED, peer);

      console.log(`[rtc] ${socket.id} joined room ${roomId} (${existingPeers.length + 1} peers)`);
    });

    socket.on(EVENTS.ROOM_LEAVE, () => {
      handleLeave(socket);
    });

    socket.on(
      EVENTS.SIGNAL_OFFER,
      ({ to, sdp }: { to: string; sdp: RTCSessionDescriptionInit }) => {
        rtc.to(to).emit(EVENTS.SIGNAL_OFFER, { from: socket.id, sdp });
      }
    );

    socket.on(
      EVENTS.SIGNAL_ANSWER,
      ({ to, sdp }: { to: string; sdp: RTCSessionDescriptionInit }) => {
        rtc.to(to).emit(EVENTS.SIGNAL_ANSWER, { from: socket.id, sdp });
      }
    );

    socket.on(
      EVENTS.SIGNAL_ICE,
      ({ to, candidate }: { to: string; candidate: RTCIceCandidateInit }) => {
        rtc.to(to).emit(EVENTS.SIGNAL_ICE, { from: socket.id, candidate });
      }
    );

    socket.on(EVENTS.MEDIA_STATE, ({ audio, video }: { audio: boolean; video: boolean }) => {
      const roomId = findRoomBySocket(socket.id);
      if (!roomId) return;
      updateMedia(roomId, socket.id, { audio, video });
      socket.to(roomId).emit(EVENTS.PEER_MEDIA, { socketId: socket.id, audio, video });
    });

    socket.on("disconnect", () => {
      console.log(`[rtc] disconnected: ${socket.id}`);
      handleLeave(socket);
    });
  });
}

function handleLeave(socket: AuthSocket): void {
  const roomId = findRoomBySocket(socket.id);
  if (!roomId) return;
  removePeer(socket.id, roomId);
  socket.to(roomId).emit(EVENTS.PEER_LEFT, { socketId: socket.id });
  socket.leave(roomId);
  console.log(`[rtc] ${socket.id} left room ${roomId}`);
}
