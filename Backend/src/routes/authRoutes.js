import express from "express";
import passport from "passport";
import { oauthSuccess, refreshToken, logout, logoutAll, getSessions, getMe, updateGitHubToken } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const whitelist = ["http://localhost:5173", "http://localhost:5174", "https://admin.shipyard.io"];

const handleOriginCookie = (req, res, next) => {
  const origin = req.query.origin;
  if (origin === "admin" || origin === "client") {
    res.cookie("login_origin", origin, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 5 * 60 * 1000 // 5 minutes
    });
  } else if (!origin) {
    res.clearCookie("login_origin");
  } else {
    return res.status(400).json({ success: false, message: "Invalid origin parameter." });
  }
  next();
};

// Google
router.get("/google", handleOriginCookie, passport.authenticate("google", { scope: ["profile", "email"], session: false }));
router.get("/google/callback",
  passport.authenticate("google", { failureRedirect: "/login", session: false }),
  oauthSuccess
);

// GitHub
router.get("/github", handleOriginCookie, passport.authenticate("github", { scope: ["user:email"], session: false }));
router.get("/github/callback",
  passport.authenticate("github", { failureRedirect: "/login", session: false }),
  oauthSuccess
);

// Token management
router.post("/refresh", refreshToken);
router.post("/logout", logout);
router.post("/logout-all", protect, logoutAll);
router.get("/sessions", protect, getSessions);
router.get("/me", protect, getMe);
router.put("/users/github-token", protect, updateGitHubToken);

export default router;