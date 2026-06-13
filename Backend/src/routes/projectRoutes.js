import express from "express";
import { 
  deployProject, 
  getProjects, 
  streamLogs, 
  stopProject, 
  deleteProject,
  getDeploymentHistory,
  rollbackProject,
  githubWebhook,
  suspendService,
  resumeService,
  manualDeploy
} from "../controllers/projectController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Webhook public reh sakta hai (ya GitHub secret se protect karein)
router.post("/webhook/github", githubWebhook);

// Protected Routes
router.post("/deploy", protect, deployProject);
router.get(["/", ""], protect, getProjects);
router.get("/:id/logs", protect, streamLogs);
router.get("/:id/history", protect, getDeploymentHistory);
router.post("/:id/rollback/:deploymentId", protect, rollbackProject);
router.post("/:id/stop", protect, stopProject);
router.post("/:id/suspend", protect, suspendService); // Naya
router.post("/:id/resume", protect, resumeService);   // Naya
router.post("/:id/redeploy", protect, manualDeploy);  // Naya
router.delete("/:id", protect, deleteProject);

export default router;