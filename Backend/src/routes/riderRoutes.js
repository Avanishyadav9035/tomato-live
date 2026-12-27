
import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

// Update rider location
router.post("/:id/location", async (req, res) => {
  try {
    const { id } = req.params;
    const { latitude, longitude } = req.body;

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      latitude < -90 || latitude > 90 ||
      longitude < -180 || longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required",
      });
    }

    const rider = await prisma.rider.update({
      where: { id },
      data: {
        latitude,
        longitude,
        isOnline: true,
        lastSeenAt: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      message: "Rider location updated",
      rider,
    });

  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Rider not found",
      });
    }

    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to update rider location",
    });
  }
});

export default router;
