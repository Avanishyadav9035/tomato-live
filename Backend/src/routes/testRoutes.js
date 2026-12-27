
import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

router.post("/customer", async (req, res) => {
  try {
    const { name, email } = req.body;

    const customer = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: "DEVELOPMENT_ONLY",
        role: "CUSTOMER"
      }
    });

    res.status(201).json({
      success: true,
      customer
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

router.post("/restaurant", async (req, res) => {
  try {
    const { name, latitude, longitude } = req.body;

    const restaurant = await prisma.restaurant.create({
      data: {
        name,
        latitude,
        longitude
      }
    });

    res.status(201).json({
      success: true,
      restaurant
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

export default router;
