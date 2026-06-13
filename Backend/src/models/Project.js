import mongoose from "mongoose";

const envVarSchema = new mongoose.Schema({
  key: String,
  value: String,
}, { _id: false });

const projectSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  name: {
    type: String,
    required: true
  },
  githubUrl: {
    type: String,
    required: true
  },
  rootDir: {
    type: String,
    default: "/"
  },
  buildCommand: {
    type: String,
    default: "npm install"
  },
  startCommand: {
    type: String,
    default: "node index.js"
  },
  envVars: [envVarSchema],
  serviceType: { type: String, enum: ["static", "node", "nextjs", "python"], default: null },
  internalPort: { type: Number, default: null },

  // Docker info
  containerId: String,
  containerName: String,
  assignedPort: Number,
  publicUrl: String,

  // Status
  status: {
    type: String,
    enum: ["queued", "cloning", "installing", "building", "launching", "live", "stopped", "failed"],
    default: "queued"
  },

  // Resource usage (for stats dashboard)
  memoryUsage: Number,
  cpuUsage: Number,

  // Logs
  logs: [{
    message: String,
    timestamp: { type: Date, default: Date.now }
  }],
  currentDeployment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Deployment"
  }
}, { timestamps: true });

export default mongoose.model("Project", projectSchema);