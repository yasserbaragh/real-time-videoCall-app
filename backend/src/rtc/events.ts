export const EVENTS = {
  // Client → Server
  ROOM_JOIN: "room:join",
  ROOM_LEAVE: "room:leave",
  SIGNAL_OFFER: "signal:offer",
  SIGNAL_ANSWER: "signal:answer",
  SIGNAL_ICE: "signal:ice",
  MEDIA_STATE: "media:state",

  // Server → Client
  ROOM_PEERS: "room:peers",
  ROOM_FULL: "room:full",
  PEER_JOINED: "peer:joined",
  PEER_LEFT: "peer:left",
  PEER_MEDIA: "peer:media",
} as const;
