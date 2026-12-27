import crypto from "crypto";
import "dotenv/config";

const body = {
  eventId: "event-001",
  paymentId: "YOUR_ACTUAL_PAYMENT_ID",
  status: "SUCCESS"
};

const rawBody = JSON.stringify(body);

const signature = crypto
  .createHmac("sha256", process.env.PAYMENT_WEBHOOK_SECRET)
  .update(rawBody)
  .digest("hex");

console.log("Signature:", signature);
console.log("Body:", rawBody);