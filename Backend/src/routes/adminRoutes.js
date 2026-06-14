import express from "express";
import { 
  getAdminStats, 
  getAllUsers, 
  getAllProjects, 
  toggleUserBlock, 
  updateUserRole 
} from "../controllers/adminController.js";
import { protect, isAdmin, isModeratorOrAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

// Apply protect to all routes under this router
router.use(protect);

router.get("/stats", isModeratorOrAdmin, getAdminStats);
router.get("/users", isModeratorOrAdmin, getAllUsers);
router.get("/projects", isModeratorOrAdmin, getAllProjects);

router.patch("/users/:id/block", isAdmin, toggleUserBlock);
router.patch(
  "/users/:id/role", 
  isAdmin, 
  (req, res, next) => {
    const { role } = req.body;
    if (!["user", "moderator", "admin"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role value. Must be 'user', 'moderator', or 'admin'." });
    }
    next();
  },
  updateUserRole
);

export default router;
