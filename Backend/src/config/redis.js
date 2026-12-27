
import "dotenv/config";
import Redis from "ioredis";

const redis = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  connectTimeout: 10000,
  retryStrategy(times) {
    return Math.min(times * 1000, 5000);
  },
});

redis.on("connect", () => {
  console.log("Redis TCP connection established!");
});

redis.on("ready", () => {
  console.log("Redis is ready!");
});

redis.on("error", (error) => {
  console.error("Redis error:", error.message); 
});

export default redis;
