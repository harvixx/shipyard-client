import fs from "fs";
import path from "path";
import Project from "../models/Project.js";
import Deployment from "../models/Deployment.js";
import {
  handleDeployment,
  appendLog,
  getNextAvailablePort,
  startRuntimeLogs,
  handleRollback,
  handleWebhookUpdate,
  detectProjectType
} from "../utils/deployer.js";
import { __dirname } from "../../server.js";
import { exec as execCb } from "child_process";
import util from "util";

const execAsync = util.promisify(execCb);
export const sseClients = new Map();

// ── POST /api/projects/deploy ──
export const deployProject = async (req, res, next) => {
  try {
    const { name, githubUrl, rootDir, buildCommand, startCommand, envVars, serviceType, internalPort } = req.body;
    const userId = req.user.userId;

    if (!name || !githubUrl) {
      return res.status(400).json({ message: "Name and GitHub URL are required." });
    }

    if (!githubUrl.startsWith("https://github.com/")) {
      return res.status(400).json({ message: "Invalid GitHub URL." });
    }

    const safeName = name.replace(/[^a-zA-Z0-9-_]/g, "").substring(0, 30);
    const assignedPort = await getNextAvailablePort();

    const project = await Project.create({
      userId,
      name: safeName,
      githubUrl,
      rootDir: rootDir || "/",
      buildCommand,
      startCommand,
      envVars: envVars || [],
      serviceType: serviceType || null,
      internalPort: internalPort || null,
      assignedPort,
      status: "queued",
    });

    res.status(201).json({
      message: "Deployment started!",
      projectId: project._id,
      assignedPort
    });

    handleDeployment(project._id, sseClients).catch(err => console.error("Deployment Error:", err));
  } catch (err) {
    next(err);
  }
};

// ── GET /api/projects ──
export const getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ userId: req.user.userId })
      .select("-logs -containerId")
      .sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/projects/:id/logs ── (SSE — live logs)
export const streamLogs = async (req, res, next) => {
  try {
    const { id } = req.params;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const project = await Project.findById(id).select("logs status containerName");
    if (!project) return res.end();

    res.write(`event: status\ndata: ${JSON.stringify({ status: project.status })}\n\n`);

    project.logs.forEach(log => {
      res.write(`event: log\ndata: ${JSON.stringify(log)}\n\n`);
    });

    // Resilience check
    if (project.status === "live" && project.containerName) {
      startRuntimeLogs(id, project.containerName, sseClients);
    }

    if (!sseClients.has(id)) sseClients.set(id, []);
    sseClients.get(id).push(res);

    req.on("close", () => {
      const clients = sseClients.get(id) || [];
      sseClients.set(id, clients.filter(c => c !== res));
    });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/projects/:id/stop ──
export const stopProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    if (project.containerName) {
      try {
        await execAsync(`docker stop ${project.containerName} && docker rm ${project.containerName}`);
      } catch (e) {
        console.error("Docker stop error:", e.message);
      }
    }

    await Project.findByIdAndUpdate(req.params.id, { status: "stopped" });
    res.json({ message: "Container stopped" });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/projects/:id ──
export const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    if (project.containerName) {
      try {
        await execAsync(`docker stop ${project.containerName} && docker rm ${project.containerName}`);
        await execAsync(`docker rmi ${project.containerName}-img --force`); // Image cleanup
      } catch (e) {
        console.error("Cleanup error:", e.message);
      }
    }

    const outputDir = path.resolve(__dirname, `../../workspaces/${project.name}-${project._id}`);
    if (fs.existsSync(outputDir)) {
      fs.rmSync(outputDir, { recursive: true, force: true });
    }

    await Project.findByIdAndDelete(req.params.id);
    res.json({ message: "Project deleted successfully." });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/projects/:id/history ──
export const getDeploymentHistory = async (req, res, next) => {
  try {
    const deployments = await Deployment.find({ projectId: req.params.id })
      .sort({ createdAt: -1 });
    res.json(deployments);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/projects/:id/rollback/:deploymentId ──
export const rollbackProject = async (req, res, next) => {
  try {
    const { id, deploymentId } = req.params;
    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    res.json({ message: "Rollback process started!" });

    handleRollback(id, deploymentId, sseClients).catch(err =>
      console.error("Rollback Error:", err)
    );
  } catch (err) {
    next(err);
  }
};

// ── POST /api/projects/webhook/github ──
export const githubWebhook = async (req, res, next) => {
  try {
   const { ref, repository } = req.body;

    if (!repository) return res.status(400).send("Invalid Webhook Data");
    if (ref !== 'refs/heads/main') {
      console.log(`[Webhook] Ignoring push to branch: ${ref}`);
      return res.status(200).send("Ignoring non-main branch push");
    }

    const githubUrl = repository.html_url;
    const project = await Project.findOne({
      githubUrl: { $regex: githubUrl, $options: 'i' }
    });

    if (!project) {
      return res.status(404).json({ message: "No project linked to this repository" });
    }

    res.status(200).send("Webhook received, redeploying...");

    handleWebhookUpdate(project._id, sseClients).catch(err =>
      console.error("Webhook Update Error:", err)
    );
  } catch (err) {
    next(err);
  }
};

export const suspendService = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    if (project.containerName) {
      await execAsync(`docker stop ${project.containerName} && docker rm ${project.containerName}`);
    }

    project.status = "stopped";
    await project.save();
    
    res.json({ message: "Service suspended successfully" });
  } catch (err) {
    next(err);
  }
};

export const resumeService = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).populate('currentDeployment');
    if (!project || !project.currentDeployment) {
      return res.status(400).json({ message: "No deployment found to resume" });
    }

    const safeName = project.name.replace(/[^a-zA-Z0-9-_]/g, "").substring(0, 30);
    const outputDir = path.resolve(__dirname, `../../workspaces/${safeName}-${project._id}`);
    const projectRootDir = path.join(outputDir, project.rootDir || "");
    const type = project.serviceType || detectProjectType(projectRootDir, project.buildCommand, project.startCommand);

    const internalPortMap = {
      static: 80,
      "static-html": 80,
      nextjs: 3000,
      node: project.internalPort || 3000,
      "node-server": project.internalPort || 3000,
      python: project.internalPort || 8000,
    };
    const internalPort = internalPortMap[type] || 3000;
    const envVars = project.currentDeployment.envVars || project.envVars;
    const envFlags = envVars && envVars.length > 0
      ? envVars.map(ev => `-e ${ev.key}="${ev.value}"`).join(" ")
      : "";

    const finalEnvFlags = `-e PORT="${internalPort}"${envFlags ? " " + envFlags : ""}`;

    await execAsync(
      `docker run -d --name ${project.containerName} ${finalEnvFlags} -p ${project.assignedPort}:${internalPort} ${project.currentDeployment.imageName}`
    );

    project.status = "live";
    await project.save();

    startRuntimeLogs(project._id, project.containerName, sseClients);
    res.json({ message: "Service resumed successfully" });
  } catch (err) {
    next(err);
  }
};

export const manualDeploy = async (req, res, next) => {
  try {
    const { id } = req.params;
    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    res.json({ message: "Re-deployment started!" });

    handleDeployment(id, sseClients).catch(err => 
      console.error("Manual Deploy Error:", err)
    );
  } catch (err) {
    next(err);
  }
};