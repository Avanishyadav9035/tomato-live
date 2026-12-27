
import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

// POST /api/orders
router.post("/", async (req, res) => {
  try {
    const { customerId, restaurantId, totalAmount } = req.body;

    // Step 1: Validate input
    if (
      typeof customerId !== "string" ||
      !customerId.trim() ||
      typeof restaurantId !== "string" ||
      !restaurantId.trim() ||
      !Number.isSafeInteger(totalAmount) ||
      totalAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order details"
      });
    }

    // Step 2: Get idempotency key
    const idempotencyKey =
      req.headers["idempotency-key"];

    if (
      typeof idempotencyKey !== "string" ||
      !idempotencyKey.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Idempotency-Key is required"
      });
    }

    // Step 3: Check existing order
    const existingOrder = await prisma.order.findUnique({
      where: {
        idempotencyKey
      }
    });

    if (existingOrder) {
      return res.status(200).json({
        success: true,
        message: "Order already exists",
        order: existingOrder
      });
    }

    // Step 4: Create order
    const order = await prisma.order.create({
      data: {
        customer: {
          connect: { id: customerId.trim() }
        },
        restaurant: {
          connect: { id: restaurantId.trim() }
        },
        totalAmount,
        idempotencyKey
      }
    });

    // Step 5: Send response
    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      order
    });

  } catch (error) {
    console.error("Order Creation Error:", error);

    // Handle duplicate idempotency key
    if (error.code === "P2002") {
      const existingOrder = await prisma.order.findUnique({
        where: {
          idempotencyKey: req.headers["idempotency-key"]
        }
      });

      if (existingOrder) {
        return res.status(200).json({
          success: true,
          message: "Order already exists",
          order: existingOrder
        });
      }
    }

    if (error.code === "P2003" || error.code === "P2025") {
      return res.status(400).json({
        success: false,
        message: "Customer or restaurant does not exist"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
});

export default router;
