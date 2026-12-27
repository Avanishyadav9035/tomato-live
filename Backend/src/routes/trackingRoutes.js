
import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

router.get("/:id/track", async (req, res) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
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

    return res.status(200).json({
      success: true,
      tracking: {
        orderId: order.id,
        status: order.status,
        restaurant: {
          name: order.restaurant.name,
          latitude: order.restaurant.latitude,
          longitude: order.restaurant.longitude
        },
        rider: order.assignedRider
          ? {
              id: order.assignedRider.id,
              name: order.assignedRider.name,
              latitude: order.assignedRider.latitude,
              longitude: order.assignedRider.longitude,
              isOnline: order.assignedRider.isOnline,
              lastSeenAt: order.assignedRider.lastSeenAt
            }
          : null
      }
    });

  } catch (error) {
    console.error("Tracking error:", error);
    return res.status(500).json({
      success: false,
      message: "Tracking failed"
    });
  }
});

export default router;
