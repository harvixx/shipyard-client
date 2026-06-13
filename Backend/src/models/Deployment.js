import mongoose from "mongoose";

const deploymentSchema = new mongoose.Schema({
  projectId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Project", 
    required: true 
  },
  // Unique Image Name (e.g., sy-project-1714640000)
  imageName: { 
    type: String, 
    required: true 
  },
  // GitHub commit info (optional, par pitch mein acha lagega)
  commitHash: String,
  commitMessage: String,
  
  status: { 
    type: String, 
    enum: ["success", "failed"], 
    default: "success" 
  },
  
  // Snapshots of variables used at that time
  envVars: [{ key: String, value: String }],

}, { timestamps: true });

export default mongoose.model("Deployment", deploymentSchema);