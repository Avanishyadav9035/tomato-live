
import express from "express";
import prisma from "../config/db.js";
import crypto from "crypto";

const router = express.Router();

// Create mock payment
router.post("/:orderId/create", async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    const payment = await prisma.payment.create({
      data: {
        orderId,
        amount: order.totalAmount
      }
    });

    res.status(201).json({
      success: true,
      message: "Mock payment created",
      payment
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Payment creation failed"
    });
  }
});

// Verify payment webhook
router.post("/webhook", async (req, res) => {
  try {
    const signature = req.headers["x-signature"];
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;

    if (!signature || !secret || !req.rawBody) {
      return res.status(400).json({
        success: false,
        message: "Missing signature or webhook configuration"
      });
    }

    const expected = crypto
      .createHmac("sha256", secret)
      .update(req.rawBody)
      .digest("hex");

    const receivedBuffer = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expected, "hex");

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid webhook signature"
      });
    }

    const { eventId, paymentId, status } = req.body;

    if (!eventId || !paymentId ||
        !["SUCCESS", "FAILED"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook data"
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.paymentWebhookEvent.create({
        data: { eventId }
      });

      const payment = await tx.payment.findUnique({
        where: { id: paymentId }
      });

      if (!payment) {
        throw new Error("PAYMENT_NOT_FOUND");
      }

      if (payment.status !== "PENDING") {
        throw new Error("PAYMENT_ALREADY_PROCESSED");
      }

      await tx.payment.update({
        where: { id: paymentId },
        data: { status }
      });
    });

    return res.json({
      success: true,
      message: "Payment webhook processed"
    });

  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Duplicate webhook event"
      });
    }

    if (error.message === "PAYMENT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Payment not found"
      });
    }

    if (error.message === "PAYMENT_ALREADY_PROCESSED") {
      return res.status(409).json({
        success: false,
        message: "Payment already processed"
      });
    }

    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Webhook processing failed"
    });
  }
});

export default router;
