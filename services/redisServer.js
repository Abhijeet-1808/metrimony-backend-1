const { createAdapter } = require("@socket.io/redis-adapter");
const Redis = require("ioredis");

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

// Redis clients
const pubClient = new Redis(REDIS_URL, { maxRetriesPerRequest: null });
const subClient = pubClient.duplicate();
const redisClient = pubClient;

// Redis adapter for Socket.IO
function initRedisAdapter(io) {
  io.adapter(createAdapter(pubClient, subClient));

  pubClient.on("connect", () => console.log("✅ Redis pubClient connected"));
  pubClient.on("error", (err) => console.error("❌ Redis pubClient error:", err.message));

  subClient.on("connect", () => console.log("✅ Redis subClient connected"));
  subClient.on("error", (err) => console.error("❌ Redis subClient error:", err.message));
}

// Presence helpers
async function addPresence(userId, socketId) {
  await redisClient.sadd("online:users", userId);
  await redisClient.sadd(`online:sockets:${userId}`, socketId);
}

async function removePresence(userId, socketId) {
  await redisClient.srem(`online:sockets:${userId}`, socketId);
  const remaining = await redisClient.scard(`online:sockets:${userId}`);
  if (remaining === 0) {
    await redisClient.multi()
      .del(`online:sockets:${userId}`)
      .srem("online:users", userId)
      .exec();
  }
}

async function getOnlineUsers() {
  return redisClient.smembers("online:users");
}

module.exports = {
  initRedisAdapter,
  addPresence,
  removePresence,
  getOnlineUsers,
  redisClient,
};
