
import express from "express";
import prisma from "../config/db.js";

const router = express.Router();

router.post("/:id/offers/:offerId/accept", async (req, res) => {
  try {
    const { id, offerId } = req.params;

    const result = await prisma.$transaction(async (tx) => {
      const offer = await tx.riderOffer.findUnique({
        where: { id: offerId },
        include: { order: true, rider: true }
      });

      if (!offer || offer.riderId !== id || offer.orderId !== req.body.orderId && req.body.orderId) {
        throw new Error("INVALID_OFFER");
      }

      if (offer.accepted || offer.expiresAt <= new Date()) {
        throw new Error("OFFER_EXPIRED_OR_USED");
      }

      const assigned = await tx.order.updateMany({
        where: {
          id: offer.orderId,
          assignedRiderId: null,
          status: "PLACED"
        },
        data: {
          assignedRiderId: id,
          status: "ACCEPTED"
        }
      });

      if (assigned.count !== 1) {
        throw new Error("ORDER_ALREADY_ASSIGNED");
      }

      const capacity = await tx.rider.updateMany({
        where: {
          id,
          isOnline: true,
          activeOrders: { lt: offer.rider.capacity }
        },
        data: {
          activeOrders: { increment: 1 }
        }
      });

      if (capacity.count !== 1) {
        throw new Error("NO_CAPACITY");
      }

      await tx.riderOffer.update({
        where: { id: offerId },
        data: { accepted: true }
      });

      return { orderId: offer.orderId, riderId: id };
    });

    return res.json({
      success: true,
      message: "Offer accepted successfully",
      assignment: result
    });

  } catch (error) {
    const messages = {
      INVALID_OFFER: [404, "Invalid rider offer"],
      OFFER_EXPIRED_OR_USED: [400, "Offer expired or already accepted"],
      ORDER_ALREADY_ASSIGNED: [409, "Order already assigned"],
      NO_CAPACITY: [409, "Rider has no available capacity"]
    };

    const failure = messages[error.message];

    if (failure) {
      return res.status(failure[0]).json({
        success: false,
        message: failure[1]
      });
    }

    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Offer acceptance failed"
    });
  }
});

export default router;
