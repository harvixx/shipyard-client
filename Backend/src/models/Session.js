import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  refreshToken: { type: String, required: true },
  deviceInfo: String,   // "Chrome on Windows"
  ipAddress: String,
  isValid: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now, expires: "7d" }, // auto-delete after 7d
});

export default mongoose.model("Session", sessionSchema);