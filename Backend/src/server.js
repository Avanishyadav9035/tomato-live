
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import testRoutes from "./routes/testRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import redisRoutes from "./routes/redisRoutes.js";
import orderReadRoutes from "./routes/orderReadRoutes.js";
import orderStatusRoutes from "./routes/orderStatusRoutes.js";
import riderRoutes from "./routes/riderRoutes.js";
import dispatchRoutes from "./routes/dispatchRoutes.js";
import offerRoutes from "./routes/offerRoutes.js";
import trackingRoutes from "./routes/trackingRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";


dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(helmet());
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = Buffer.from(buf);
  }
}));

// Test API Routes
app.use("/api/test", testRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/redis", redisRoutes);
app.use("/api/orders", orderReadRoutes);
app.use("/api/orders", orderStatusRoutes);
app.use("/api/riders", riderRoutes);
app.use("/api", dispatchRoutes);
app.use("/api/riders", offerRoutes);
app.use("/api/orders", trackingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/support", supportRoutes);


// Home route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Tomato Live Backend"
  });
});

// Health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "healthy"
  });
});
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


// Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
