// ===== app.js =====

// 1️⃣ Load environment variables
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const http = require("http");
const session = require("express-session");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const passport = require("./config/passport");

// 2️⃣ Redis services
const {
  initRedisAdapter,
  addPresence,
  getOnlineUsers,
  redisClient,
} = require("./services/redisServer");

// 3️⃣ Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

// ===== CORS =====
const CORS_ORIGINS = [
  "http://127.0.0.1:5500",
  "http://localhost:5173",
  "http://localhost:3000",
  "http://localhost:5174",
];

app.use(
  cors({
    origin: CORS_ORIGINS,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// ===== Middleware =====
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.disable("etag");

// Prevent caching
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// ===== Request Logger (dev only) =====
if (process.env.NODE_ENV === "development") {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
  });
}

// ===== Express session =====
app.use(
  session({
    secret: process.env.SESSION_SECRET || "super-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24, // 1 day
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    },
  })
);

// ===== Initialize Passport =====
app.use(passport.initialize());
app.use(passport.session());

// ===== OAuth Routes =====
app.get(
  "/api/auth/google",
  passport.authenticate("google", { scope: ["profile", "email"], prompt: "select_account" })
);
app.get(
  "/api/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/login" }),
  (req, res) => res.redirect("http://localhost:5173/dashboard")
);

app.get(
  "/api/auth/facebook",
  passport.authenticate("facebook", { scope: ["email"] })
);
app.get(
  "/api/auth/facebook/callback",
  passport.authenticate("facebook", { failureRedirect: "/login" }),
  (req, res) => res.redirect("http://localhost:5173/dashboard")
);

// ===== Socket.IO + Redis Adapter =====
const io = new Server(server, { cors: { origin: CORS_ORIGINS, credentials: true } });
initRedisAdapter(io);
app.set("io", io);

// ===== API Routes =====
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/user", require("./routes/UserRoutes"));
app.use("/api/profile", require("./routes/ProfileRoutes"));
app.use("/api/discover", require("./routes/discoverRoutes"));
app.use("/api/messages", require("./routes/messageRoutes"));
app.use("/api/communication", require("./routes/communicationRoutes"));
app.use("/api/search", require("./routes/searchRoutes"));
app.use("/api/connections", require("./routes/ConnectionRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/settings", require("./routes/usersettingsRoutes"));
app.use("/api/shortlist", require("./routes/shortlistRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));

// ✅ Preferences route (fixed)
app.use("/api/preferences", require("./routes/preferenceRoutes"));
const locationRoutes = require("./routes/locationRoutes");

app.use("/api/location", locationRoutes);

// ===== Serve uploads =====
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ===== Error Handler =====
const errorHandler = require("./middlewares/errorHandler");
app.use(errorHandler);

// ===== Socket.IO Events =====
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("join", async (userId) => {
    if (!userId) return;
    socket.join(userId);
    await addPresence(userId, socket.id);

    const users = await getOnlineUsers();
    io.emit("online-users", users);
    socket.broadcast.emit("user-online", userId);
  });

  socket.on("send-message", async ({ from, to, content }) => {
    try {
      const trimmed = content?.trim();
      if (!from || !to || !trimmed) return;

      const payload = {
        _id: Date.now().toString(),
        from,
        to,
        content: trimmed,
        timestamp: new Date().toISOString(),
        read: false,
      };

      const chatKey = `chat:${[from, to].sort().join(":")}`;
      await redisClient.rpush(chatKey, JSON.stringify(payload));
      await redisClient.ltrim(chatKey, -100, -1);

      io.to(to).emit("receive-message", payload);
      io.to(from).emit("message-sent", payload);
    } catch (err) {
      console.error("Error sending message:", err.message);
      socket.emit("error-message", "Failed to send message");
    }
  });

  socket.on("disconnect", async () => {
    try {
      const stream = redisClient.scanStream({ match: "online:sockets:*", count: 100 });
      for await (const keys of stream) {
        for (const key of keys) {
          const removed = await redisClient.srem(key, socket.id);
          if (removed) {
            const userId = key.split(":").pop();
            const remaining = await redisClient.scard(key);
            if (remaining === 0) {
              await redisClient.multi().del(key).srem("online:users", userId).exec();
              io.emit("user-offline", userId);
            }
            const users = await getOnlineUsers();
            io.emit("online-users", users);
          }
        }
      }
    } catch (e) {
      console.error("Presence cleanup failed:", e.message);
    }
  });
});

// ===== Start Server =====
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
