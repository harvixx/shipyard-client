import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  avatar: String,
  googleId: String,
  githubId: String,
  githubToken: { type: String, default: null },
  role: {
    type: String,
    enum: ["user", "moderator", "admin"],
    default: "user"
  },
  isBlocked: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

export default mongoose.model("User", userSchema);