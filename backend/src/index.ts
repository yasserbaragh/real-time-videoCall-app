import "./env"; // validate env first
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import { env } from "./env";
import { authRouter } from "./auth/routes";
import { verifyToken } from "./auth/jwt";
import { registerGateway } from "./rtc/gateway";

const app = express();

app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true }));
app.use(express.json());

app.use("/auth", authRouter);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: env.FRONTEND_ORIGIN, credentials: true },
});

const rtc = io.of("/rtc");

rtc.use((socket, next) => {
  const token = socket.handshake.auth?.token as string | undefined;
  if (!token) {
    next(new Error("unauthorized"));
    return;
  }
  try {
    const payload = verifyToken(token);
    socket.data.user = { id: payload.sub, email: payload.email };
    next();
  } catch {
    next(new Error("unauthorized"));
  }
});

registerGateway(rtc);

httpServer.listen(env.PORT, () => {
  console.log(`[server] listening on http://localhost:${env.PORT}`);
});
