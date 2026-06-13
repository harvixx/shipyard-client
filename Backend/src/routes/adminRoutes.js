import express from "express";
import { 
  getAdminStats, 
  getAllUsers, 
  getAllProjects, 
  toggleUserBlock, 
  updateUserRole 
} from "../controllers/adminController.js";
import { protect, isAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

// Apply protect and isAdmin to all routes under this router
router.use(protect);
router.use(isAdmin);

router.get("/stats", getAdminStats);
router.get("/users", getAllUsers);
router.get("/projects", getAllProjects);

router.patch("/users/:id/block", toggleUserBlock);
router.patch("/users/:id/role", updateUserRole);

export default router;
