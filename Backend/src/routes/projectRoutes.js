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
  manualDeploy,
  updateProject,
  streamMetrics
} from "../controllers/projectController.js";
import { protect, canAccessProject } from "../middleware/authMiddleware.js";

const router = express.Router();

// Webhook public reh sakta hai (ya GitHub secret se protect karein)
router.post("/webhook/github", githubWebhook);

// Protected Routes
router.post("/deploy", protect, deployProject);
router.get(["/", ""], protect, getProjects);
router.put("/:id", protect, canAccessProject, updateProject);
router.get("/:id/logs", protect, canAccessProject, streamLogs);
router.get("/:id/metrics", protect, canAccessProject, streamMetrics);
router.get("/:id/history", protect, canAccessProject, getDeploymentHistory);
router.post("/:id/rollback/:deploymentId", protect, canAccessProject, rollbackProject);
router.post("/:id/stop", protect, canAccessProject, stopProject);
router.post("/:id/suspend", protect, canAccessProject, suspendService); // Naya
router.post("/:id/resume", protect, canAccessProject, resumeService);   // Naya
router.post("/:id/redeploy", protect, canAccessProject, manualDeploy);  // Naya
router.delete("/:id", protect, canAccessProject, deleteProject);

export default router;