
import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const rad = (value) => (value * Math.PI) / 180;

  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

router.post("/orders/:id/dispatch", async (req, res) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { restaurant: true }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    if (order.assignedRiderId) {
      return res.status(409).json({
        success: false,
        message: "Order already assigned"
      });
    }

    if (order.status !== "PLACED") {
      return res.status(400).json({
        success: false,
        message: "Only PLACED orders can be dispatched"
      });
    }

    const riders = await prisma.rider.findMany({
      where: {
        isOnline: true,
        lastSeenAt: {
          gte: new Date(Date.now() - 60000)
        }
      }
    });

    const available = riders
      .filter(r =>
        r.latitude !== null &&
        r.longitude !== null &&
        r.activeOrders < r.capacity
      )
      .map(r => ({
        rider: r,
        distance: distanceKm(
          order.restaurant.latitude,
          order.restaurant.longitude,
          r.latitude,
          r.longitude
        )
      }))
      .sort((a, b) => a.distance - b.distance);

    if (!available.length) {
      return res.status(404).json({
        success: false,
        message: "No available riders found"
      });
    }

    const nearest = available[0].rider;

    const offer = await prisma.riderOffer.create({
      data: {
        orderId: id,
        riderId: nearest.id,
        expiresAt: new Date(Date.now() + 30000)
      }
    });

    return res.status(201).json({
      success: true,
      message: "Rider offer created",
      rider: nearest,
      distanceKm: Number(available[0].distance.toFixed(2)),
      offer
    });

  } catch (error) {
    console.error("Dispatch error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Offer already exists for this rider and order"
      });
    }

    res.status(500).json({
      success: false,
      message: "Dispatch failed"
    });
  }
});

export default router;
