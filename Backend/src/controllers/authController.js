import Session from "../models/Session.js";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../utils/tokenUtils.js";
import User from "../models/User.js";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

// Called after passport OAuth success
export const oauthSuccess = async (req, res, next) => {
  try {
    const user = req.user;
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Save session in DB (one entry per device/browser)
    await Session.create({
      userId: user._id,
      refreshToken,
      deviceInfo: req.headers["user-agent"]?.substring(0, 100),
      ipAddress: req.ip,
    });

    // Refresh token → httpOnly cookie (safe from XSS)
    res.cookie("refreshToken", refreshToken, COOKIE_OPTIONS);

    const originType = req.cookies.login_origin || "client";
    res.clearCookie("login_origin");

    const adminUrl = process.env.ADMIN_URL || "http://localhost:5174";
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

    // Pre-emptively block suspended accounts from logging in
    if (user.isBlocked) {
      if (originType === "admin") {
        return res.redirect(`${adminUrl}/login?error=Access+Denied%3A+Your+account+has+been+suspended.`);
      } else {
        return res.redirect(`${clientUrl}/login?error=Access+Denied%3A+Your+account+has+been+suspended.`);
      }
    }

    if (originType === "admin") {
      if (user.role === "admin" || user.role === "moderator") {
        res.redirect(`${adminUrl}/auth/callback?token=${accessToken}`);
      } else {
        res.redirect(`${adminUrl}/login?error=Access+Denied%3A+Authorized+Staff+Only.`);
      }
    } else {
      if (user.role === "moderator") {
        return res.redirect(`${clientUrl}/login?error=Access+Denied%3A+Support%2FStaff+must+use+the+Admin+Portal.`);
      }
      // If origin is 'client' or missing, automatically assign 'user' role if not set
      if (!user.role) {
        user.role = "user";
        await user.save();
      }
      res.redirect(`${clientUrl}/auth/callback?token=${accessToken}`);
    }
  } catch (err) {
    next(err);
  }
};

// Refresh access token
export const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) return res.status(401).json({ message: "No refresh token" });

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      return res.status(403).json({ message: "Invalid refresh token" });
    }
    const { userId } = decoded;

    // Check if user is blocked before issuing new tokens
    const user = await User.findById(userId);
    if (!user) {
      return res.status(401).json({ message: "Account not found." });
    }
    if (user.isBlocked) {
      return res.status(403).json({ message: "Your account is suspended." });
    }
      
    // Check if session exists and is valid
    const session = await Session.findOne({ refreshToken: token, userId, isValid: true });
    if (!session) return res.status(403).json({ message: "Session revoked or invalid" });

    // Rotate refresh token (security best practice)
    const newAccessToken = generateAccessToken(userId);
    const newRefreshToken = generateRefreshToken(userId);

    session.refreshToken = newRefreshToken;
    await session.save();

    res.cookie("refreshToken", newRefreshToken, COOKIE_OPTIONS);
    res.json({ accessToken: newAccessToken });
  } catch (err) {
    next(err);
  }
};

// Logout from current device
export const logout = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      await Session.findOneAndUpdate({ refreshToken: token }, { isValid: false });
    }
    res.clearCookie("refreshToken");
    res.json({ message: "Logged out" });
  } catch (err) {
    next(err);
  }
};

// Logout from ALL devices
export const logoutAll = async (req, res, next) => {
  try {
    await Session.updateMany({ userId: req.user.userId, isValid: true }, { isValid: false });
    res.clearCookie("refreshToken");
    res.json({ message: "Logged out from all devices" });
  } catch (err) {
    next(err);
  }
};

// Get all active sessions (for "Manage Devices" UI)
export const getSessions = async (req, res, next) => {
  try {
    const sessions = await Session.find({ userId: req.user.userId, isValid: true })
      .select("deviceInfo ipAddress createdAt");
    res.json(sessions);
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const userId = req.user?.userId || req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized: Invalid token payload" });
    }

    const user = await User.findById(userId).select("name email avatar googleId githubId role githubToken");
    if (!user) {
      console.error(`User profile fetch failed: User not found in database for ID ${userId}`);
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.json(user);
  } catch (err) {
    console.error("Error fetching user profile:", err);
    res.status(500).json({ success: false, message: "Internal Server Error during profile retrieval" });
  }
};

export const updateGitHubToken = async (req, res, next) => {
  try {
    const userId = req.user.userId || req.user.id;
    const { token } = req.body;

    await User.findByIdAndUpdate(userId, { githubToken: token || null });
    return res.status(200).json({ success: true, message: "GitHub PAT token updated successfully." });
  } catch (err) {
    next(err);
  }
};
