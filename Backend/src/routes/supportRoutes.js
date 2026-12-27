import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

router.post("/ask", async (req, res) => {
  try {
    const { orderId, question } = req.body;

    if (!orderId || !question) {
      return res.status(400).json({
        success: false,
        message: "orderId and question are required"
      });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        restaurant: true,
        assignedRider: true
      }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    const q = question.toLowerCase();
    let answer;

    if (q.includes("status") || q.includes("where") || q.includes("track")) {
      answer = `Your order status is ${order.status}.`;
    } else if (q.includes("late") || q.includes("delay")) {
      answer = `Your order status is ${order.status}. Please check tracking for updates.`;
    } else {
      answer = `Your order status is ${order.status}. Please ask about order status or delivery progress.`;
    }

    res.json({
      success: true,
      answer,
      orderId: order.id,
      status: order.status
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Support API failed"
    });
  }
});

export default router;