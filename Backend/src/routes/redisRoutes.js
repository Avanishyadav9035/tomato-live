
import express from "express";
import redis from "../config/redis.js";

const router = express.Router();

router.get("/test", async (req, res) => {
  try {
    if (redis.status === "wait") {
      await redis.connect();
    }

    const result = await redis.ping();

    res.json({
      success: true,
      message: "Upstash Redis connected!",
      response: result,
    });
  } catch (error) {
    console.error("Redis test failed:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

export default router;
