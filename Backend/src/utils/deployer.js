import util from "util";
import { exec as execCb, spawn } from "child_process";
import fs from "fs";
import path from "path";
import { __dirname } from "../../server.js";
import Project from "../models/Project.js";
import Deployment from "../models/Deployment.js"; // Import your new model
import User from "../models/User.js";

const exec = util.promisify(execCb);

// ─── Port Management ───
export async function getNextAvailablePort() {
  const used = await Project.find({}, "assignedPort");
  const usedPorts = used.map(p => p.assignedPort).filter(Boolean);
  let port = 3001;
  while (usedPorts.includes(port)) port++;
  return port;
}

// ─── Helper: DB Logs + SSE ───
export async function appendLog(projectId, message, sseClients) {
  const timestamp = new Date();
  await Project.findByIdAndUpdate(projectId, {
    $push: {
      logs: {
        $each: [{ message, timestamp }],
        $slice: -1000
      }
    }
  });
  console.log(`[LOG] ${message}`);

  const clients = sseClients.get(projectId.toString()) || [];
  clients.forEach(res => res.write(`event: log\ndata: ${JSON.stringify({ message, timestamp })}\n\n`));
}

// ─── Helper: Status update ───
export async function updateStatus(projectId, status, sseClients) {
  await Project.findByIdAndUpdate(projectId, { status });
  const clients = sseClients.get(projectId.toString()) || [];
  clients.forEach(res => res.write(`event: status\ndata: ${JSON.stringify({ status })}\n\n`));
}

// ─── Project type detect (Logic remains same) ───
export function detectProjectType(repoPath, buildCommand, startCommand) {
  const bCmd = (buildCommand || "").toLowerCase();
  const sCmd = (startCommand || "").toLowerCase();
  if (sCmd.includes("node") || sCmd.includes("npm start")) return "node-server";
  if (bCmd.includes("vite") || bCmd === "npm run build") return "static";

  const pkgPath = path.join(repoPath, "package.json");
  if (!fs.existsSync(pkgPath)) {
    if (fs.existsSync(path.join(repoPath, "requirements.txt"))) return "python";
    if (fs.existsSync(path.join(repoPath, "index.html"))) return "static-html";
    return "static-html";
  }
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (deps.next) return "nextjs";
  if (deps.vite || deps["react-scripts"] || sCmd.includes("serve")) return "static";
  return "node-server";
}

// ─── Dockerfile Generator ───
function generateDockerfile(type, buildCommand, startCommand, internalPort) {
  if (type === "static" || type === "static-html") {
    if (!buildCommand || !buildCommand.trim()) {
      return `FROM nginx:alpine\nCOPY . /usr/share/nginx/html\nEXPOSE 80`.trim();
    }
    return `FROM node:20-alpine AS builder\nWORKDIR /app\nCOPY . .\nRUN ${buildCommand || "npm install && npm run build"}\nRUN mkdir -p /shipyard_export && find /app -name "node_modules" -prune -o -type d \\( -name "dist" -o -name "build" \\) -exec cp -r {}/. /shipyard_export/ \\; -quit\nFROM nginx:alpine\nCOPY --from=builder /shipyard_export /usr/share/nginx/html\nEXPOSE 80`.trim();
  }
  if (type === "nextjs") {
    return `FROM node:20-alpine\nWORKDIR /app\nCOPY . .\nRUN ${buildCommand || "npm install && npm run build"}\nEXPOSE 3000\nCMD ["npm", "run", "start"]`.trim();
  }
  if (type === "python") {
    const port = internalPort || 8000;
    return `FROM python:3.11-slim\nWORKDIR /app\nCOPY . .\nRUN pip install --no-cache-dir -r requirements.txt\nEXPOSE ${port}\nCMD ["sh", "-c", "${startCommand}"]`.trim();
  }
  // Default node runtime (for both "node" and legacy "node-server" types)
  const port = internalPort || 3000;
  return `FROM node:20-alpine\nWORKDIR /app\nCOPY . .\nRUN ${buildCommand || "npm install"}\nEXPOSE ${port}\nCMD ["sh", "-c", "${startCommand || "node index.js"}"]`.trim();
}

// ─── Main deployment function (UPDATED for Snapshots) ───
export async function handleDeployment(projectId, sseClients) {
  const project = await Project.findById(projectId);
  if (!project) return;

  const safeName = project.name.replace(/[^a-zA-Z0-9-_]/g, "").substring(0, 30);
  const containerName = `sy-${safeName}-${projectId}`.toLowerCase().replace(/[^a-z0-9-]/g, "-");

  const versionTag = `v${Date.now()}`;
  const imageName = `${containerName}-img:${versionTag}`;
  const outputDir = path.resolve(__dirname, `../../workspaces/${safeName}-${projectId}`);

  let currentPhase = "initialization";
  try {
    // Pre-deploy validation (checks python start command before cloning/workspace creation)
    if (project.serviceType === "python" && (!project.startCommand || !project.startCommand.trim())) {
      currentPhase = "configuration";
      throw new Error("Start command is required for Python services. Please set it in project settings.");
    }

    // 1. Clone/Cleanup with Private Repo Support
    currentPhase = "cloning";
    const parentWorkspaceDir = path.dirname(outputDir);
    if (!fs.existsSync(parentWorkspaceDir)) {
      fs.mkdirSync(parentWorkspaceDir, { recursive: true });
    }

    if (!fs.existsSync(outputDir)) {
      await updateStatus(projectId, "cloning", sseClients);
      
      // Fetch the owner's profile configuration to check for a token
      const owner = await User.findById(project.userId);
      let cloneUrl = project.githubUrl;

      if (owner && owner.githubToken) {
        // Strip out the prefix and construct an authenticated clone link
        const cleanUrl = project.githubUrl.replace("https://", "");
        cloneUrl = `https://${owner.githubToken}@${cleanUrl}`;
        await appendLog(projectId, "🔐 Authenticating workspace via secure user token...", sseClients);
      }

      await exec(`git clone ${cloneUrl} "${outputDir}"`);
    } else {
      await appendLog(projectId, "🔄 Workspace exists, pulling latest...", sseClients);
      await exec(`git -C "${outputDir}" pull`);
    }

    // 2. Build Config
    currentPhase = "configuration";
    const projectRootDir = path.join(outputDir, project.rootDir || "");
    
    const type = project.serviceType || detectProjectType(projectRootDir, project.buildCommand, project.startCommand);

    if (type === "python" && (!project.startCommand || !project.startCommand.trim())) {
      throw new Error("Start command is required for Python services. Please set it in project settings.");
    }

    const dockerfile = generateDockerfile(type, project.buildCommand, project.startCommand, project.internalPort);
    fs.writeFileSync(path.join(projectRootDir, "Dockerfile"), dockerfile);

    const dockerignore = `.git\n.env\n.env.*\nnode_modules\n__pycache__\nvenv\n*.log`;
    fs.writeFileSync(path.join(projectRootDir, ".dockerignore"), dockerignore);

    // 3. Build Image
    currentPhase = "building";
    await updateStatus(projectId, "building", sseClients);
    await appendLog(projectId, `🔨 Building image: ${imageName} from ${project.rootDir || '/'}`, sseClients);
    
    await new Promise((resolve, reject) => {
      const buildProcess = spawn("docker", ["build", "-t", imageName, projectRootDir]);

      buildProcess.stdout.on("data", (data) => {
        const lines = data.toString().split('\n');
        lines.forEach(line => {
          if (line.trim()) appendLog(projectId, `[BUILD] ${line.trim()}`, sseClients);
        });
      });

      buildProcess.stderr.on("data", (data) => {
        const lines = data.toString().split('\n');
        lines.forEach(line => {
          if (line.trim()) appendLog(projectId, `[BUILD] ${line.trim()}`, sseClients);
        });
      });

      buildProcess.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Docker build failed with exit code ${code}`));
      });

      buildProcess.on("error", reject);
    });

    // 4. Swap Containers (ENVIRONMENT INJECTION ADDED HERE)
    currentPhase = "launching";
    await updateStatus(projectId, "launching", sseClients);
    try { await exec(`docker stop ${containerName}`); } catch (e) { }
    try { await exec(`docker rm ${containerName}`); } catch (e) { }

    // --- NEW: Env Vars Logic ---
    // Mapping: Database array [{key, value}] ko "-e KEY=VALUE" format mein convert karna
    const envFlags = project.envVars && project.envVars.length > 0
      ? project.envVars.map(ev => `-e ${ev.key}="${ev.value}"`).join(" ")
      : "";
    // ---------------------------

    const internalPortMap = {
      static: 80,
      "static-html": 80,
      nextjs: 3000,
      node: project.internalPort || 3000,
      "node-server": project.internalPort || 3000,
      python: project.internalPort || 8000,
    };
    const internalPort = internalPortMap[type] || 3000;

    const finalEnvFlags = `-e PORT="${internalPort}"${envFlags ? " " + envFlags : ""}`;

    // Updated command with ${finalEnvFlags}
    const { stdout: containerId } = await exec(
      `docker run -d --name ${containerName} ${finalEnvFlags} -p ${project.assignedPort}:${internalPort} ${imageName}`
    );

    // 5. Create Deployment Snapshot
    currentPhase = "finalizing";
    const deployment = await Deployment.create({
      projectId,
      imageName: imageName,
      status: "success",
      envVars: project.envVars
    });

    // 6. Update Project
    await Project.findByIdAndUpdate(projectId, {
      status: "live",
      containerId: containerId.trim(),
      containerName,
      currentDeployment: deployment._id,
      publicUrl: `http://localhost:${project.assignedPort}`,
    });

    startRuntimeLogs(projectId, containerName, sseClients);
    appendLog(projectId, "✅ Deployment Live!", sseClients);
    updateStatus(projectId, "live", sseClients);

    return { success: true };
  } catch (err) {
    console.error(`[DEPLOYMENT EXCEPTION] [Phase: ${currentPhase}] Project ID: ${projectId}`, err);
    await updateStatus(projectId, "failed", sseClients);

    let safeMessage = "❌ Deployment failed: An unexpected system error occurred.";
    if (currentPhase === "cloning") {
      await appendLog(projectId, "❌ Deployment Failed: Authentication Required. It looks like this is a Private Repository.", sseClients);
      await appendLog(projectId, "💡 HOW TO FIX THIS IN SHIPYARD:", sseClients);
      await appendLog(projectId, "1. Go to your GitHub Profile > Settings > Developer Settings > Personal Access Tokens (Classic).", sseClients);
      await appendLog(projectId, "2. Generate a new token with full 'repo' scope access permissions checked.", sseClients);
      await appendLog(projectId, "3. Open your Shipyard Account Settings > Integration Provider tab.", sseClients);
      await appendLog(projectId, "4. Paste your token into the field, save changes, and click 'Redeploy' on this project.", sseClients);
      return;
    } else if (currentPhase === "configuration") {
      if (err.message && err.message.includes("Start command is required for Python services")) {
        safeMessage = `❌ Deployment failed: ${err.message}`;
      } else {
        safeMessage = "❌ Deployment failed: Build configuration setup failed. Please check your project settings.";
      }
    } else if (currentPhase === "building") {
      if (err.message && err.message.includes("exit code")) {
        const match = err.message.match(/exit code (\d+)/);
        const code = match ? match[1] : "unknown";
        safeMessage = `❌ Deployment failed: Docker image build failed (exit code ${code}). Check build logs above for details.`;
      } else {
        safeMessage = "❌ Deployment failed: Docker service was unable to build the image.";
      }
    } else if (currentPhase === "launching") {
      safeMessage = "❌ Deployment failed: Container execution failed. Please verify your port settings and environment variables.";
    } else if (currentPhase === "finalizing") {
      safeMessage = "❌ Deployment failed: Database or finalization setup failed.";
    }

    await appendLog(projectId, safeMessage, sseClients);
  }
}

// ─── ROLLBACK FUNCTION (Instant) ───
export async function handleRollback(projectId, deploymentId, sseClients) {
  const project = await Project.findById(projectId);
  const deployment = await Deployment.findById(deploymentId);

  if (!project || !deployment) {
    appendLog(projectId, "❌ Rollback failed: Project or Deployment not found", sseClients);
    return;
  }

  let currentPhase = "initialization";
  try {
    await updateStatus(projectId, "rolling_back", sseClients);
    appendLog(projectId, `⏪ Rolling back to ${deployment.imageName}...`, sseClients);

    currentPhase = "stopping_container";
    try { await exec(`docker stop ${project.containerName}`); } catch (e) { }
    try { await exec(`docker rm ${project.containerName}`); } catch (e) { }

    currentPhase = "launching_rollback";
    const envVars = deployment.envVars || project.envVars;
    const envFlags = envVars && envVars.length > 0
      ? envVars.map(ev => `-e ${ev.key}="${ev.value}"`).join(" ")
      : "";

    const safeName = project.name.replace(/[^a-zA-Z0-9-_]/g, "").substring(0, 30);
    const outputDir = path.resolve(__dirname, `../../workspaces/${safeName}-${projectId}`);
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

    const finalEnvFlags = `-e PORT="${internalPort}"${envFlags ? " " + envFlags : ""}`;

    // 3. Purani image ko ENV FLAGS ke saath run karein
    const { stdout: containerId } = await exec(
      `docker run -d --name ${project.containerName} ${finalEnvFlags} -p ${project.assignedPort}:${internalPort} ${deployment.imageName}`
    );

    // 4. Project state update karein
    currentPhase = "finalizing";
    project.status = "live";
    project.containerId = containerId.trim();
    project.currentDeployment = deployment._id;
    await project.save();

    startRuntimeLogs(projectId, project.containerName, sseClients);
    appendLog(projectId, "✅ Rollback Successful!", sseClients);
    updateStatus(projectId, "live", sseClients);

  } catch (err) {
    console.error(`[ROLLBACK EXCEPTION] [Phase: ${currentPhase}] Project ID: ${projectId}`, err);
    await updateStatus(projectId, "failed", sseClients);

    let safeMessage = "❌ Rollback failed: An unexpected system error occurred.";
    if (currentPhase === "stopping_container") {
      safeMessage = "❌ Rollback failed: Unable to stop the currently running container.";
    } else if (currentPhase === "launching_rollback") {
      safeMessage = "❌ Rollback failed: Docker run command failed for the selected backup image.";
    } else if (currentPhase === "finalizing") {
      safeMessage = "❌ Rollback failed: Database or state update failed.";
    }
    await appendLog(projectId, safeMessage, sseClients);
  }
}
// ─── WEBHOOK / PR UPDATE ───
export async function handleWebhookUpdate(projectId, sseClients) {
  await appendLog(projectId, "⚓ GitHub Webhook received. Redeploying...", sseClients);
  return handleDeployment(projectId, sseClients);
}

// ─── Live Log Streaming ───
export function startRuntimeLogs(projectId, containerName, sseClients) {
  const logProcess = spawn("docker", ["logs", "-f", containerName]);
  logProcess.stdout.on("data", (data) => appendLog(projectId, `[APP] ${data.toString().trim()}`, sseClients));
  
  logProcess.stderr.on("data", (data) => {
    const logStr = data.toString().trim();
    if (!logStr) return;

    // Check if the log is just Gunicorn/Uvicorn startup info metrics
    const isPythonInfo = logStr.toLowerCase().includes("[info]") || 
                         logStr.toLowerCase().includes("listening at") ||
                         logStr.toLowerCase().includes("booting worker");

    if (isPythonInfo) {
      appendLog(projectId, `[APP] ${logStr}`, sseClients);
    } else {
      appendLog(projectId, `[ERROR] ${logStr}`, sseClients);
    }
  });
}