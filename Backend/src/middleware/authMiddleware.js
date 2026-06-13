import { verifyAccessToken } from "../utils/tokenUtils.js";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  let authHeader = req.headers.authorization;
  
  // Allow token via query param for SSE (EventSource)
  if (!authHeader && req.query.token) {
    authHeader = `Bearer ${req.query.token}`;
  }

  if (!authHeader?.startsWith("Bearer "))
    return res.status(401).json({ message: "No token" });

  try {
    const decoded = verifyAccessToken(authHeader.split(" ")[1]);
    
    // Check if the user exists and is not blocked
    const user = await User.findById(decoded.userId || decoded.id);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: "Your account has been suspended by an administrator." });
    }

    // Upgrade req.user to full document context
    req.user = user;
    // Map userId for compatibility with other controllers
    req.user.userId = user._id.toString();

    next();
  } catch {
    res.status(401).json({ message: "Token expired or invalid" });
  }
};

export const isAdmin = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized: Missing Session." });
    }

    // Defensive lookup handling both id structures
    const lookupId = req.user.userId || req.user.id || req.user._id;
    if (!lookupId) {
      return res.status(403).json({ success: false, message: "Access Denied: Malformed token payload." });
    }

    const user = await User.findById(lookupId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Access Denied: Admins Only." });
    }

    req.user = user; // Upgrade req.user to full document context
    next();
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal Auth Authorization Error." });
  }
};