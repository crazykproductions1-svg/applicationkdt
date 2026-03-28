import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import app from "./app.js";
import { logger } from "./lib/logger.js";
import { startSession, updateSession, endSession, getAllSessions } from "./lib/session-store.js";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error("PORT environment variable is required but was not provided.");
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const httpServer = createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true,
  },
  path: "/socket.io",
});

io.on("connection", (socket) => {
  logger.info({ socketId: socket.id }, "Socket connected");

  socket.on("join-admin", () => {
    socket.join("admin-room");
    logger.info({ socketId: socket.id }, "Admin joined spectate room");
  });

  socket.on("session-start", (data: { code?: string }) => {
    const code = data?.code;
    if (!code) return;
    startSession(socket.id, code);
    io.to("admin-room").emit("spectate:sessions-updated");
    logger.info({ socketId: socket.id }, "Candidate session started");
  });

  socket.on("form-update", (formData: Record<string, unknown>) => {
    updateSession(socket.id, formData);
    io.to("admin-room").emit("spectate:form-update", {
      sessionId: socket.id,
      formData,
    });
  });

  socket.on("session-end", () => {
    endSession(socket.id);
    io.to("admin-room").emit("spectate:sessions-updated");
    logger.info({ socketId: socket.id }, "Candidate session ended");
  });

  socket.on("spectate-session", (data: { sessionId?: string }) => {
    if (data?.sessionId) {
      socket.join(`session-${data.sessionId}`);
    }
  });

  socket.on("disconnect", () => {
    endSession(socket.id);
    io.to("admin-room").emit("spectate:sessions-updated");
    logger.info({ socketId: socket.id }, "Socket disconnected");
  });
});

httpServer.listen(port, () => {
  logger.info({ port }, "Server listening");
});
