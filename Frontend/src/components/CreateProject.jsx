import { useState } from "react";
import { Rocket, Plus, Trash2, GitBranch, FileText, ChevronRight, X, Folder, ArrowLeft, Globe, Server, Layers, Terminal } from "lucide-react";
import projectService from "../api/services/projectService";
import { toast } from "sonner";

const PYTHON_PRESETS = {
  flask: "gunicorn app:app --bind 0.0.0.0:$PORT",
  fastapi: "uvicorn main:app --host 0.0.0.0 --port $PORT",
  django: "gunicorn myproject.wsgi --bind 0.0.0.0:$PORT",
  custom: "",
};

export default function CreateProject({ onProjectCreated }) {
  const [formData, setFormData] = useState({
    name: "",
    githubUrl: "",
    rootDir: "/",
    buildCommand: "npm run build", // default for static type
    startCommand: "",
    envVars: [],
    serviceType: "static",
    internalPort: "",
  });
  
  const [step, setStep] = useState("select");
  const [pythonPreset, setPythonPreset] = useState("flask");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const resetForm = () => {
    setFormData({
      name: "",
      githubUrl: "",
      rootDir: "/",
      buildCommand: "npm run build",
      startCommand: "",
      envVars: [],
      serviceType: "static",
      internalPort: "",
    });
    setPythonPreset("flask");
    setShowAdvanced(false);
    setShowPaste(false);
    setErrors({});
    setStep("select");
  };

  const handlePresetChange = (preset) => {
    setPythonPreset(preset);
    const startCmd = PYTHON_PRESETS[preset] !== undefined ? PYTHON_PRESETS[preset] : "";
    setFormData((prev) => ({
      ...prev,
      startCommand: startCmd,
    }));
    if (errors.startCommand) {
      setErrors((prevErrors) => ({ ...prevErrors, startCommand: null }));
    }
  };

  const handleServiceTypeChange = (type) => {
    let buildCmd = "";
    let startCmd = "";
    let port = "";

    if (type === "static") {
      buildCmd = "npm run build";
      startCmd = "";
      port = "";
    } else if (type === "node") {
      buildCmd = "npm install";
      startCmd = "node index.js";
      port = "3000";
    } else if (type === "nextjs") {
      buildCmd = "npm run build";
      startCmd = "npm start";
      port = "3000";
    } else if (type === "python") {
      buildCmd = "pip install -r requirements.txt";
      startCmd = pythonPreset === "custom" ? "" : (PYTHON_PRESETS[pythonPreset] || "gunicorn app:app --bind 0.0.0.0:$PORT");
      port = "8000";
    }

    setFormData((prev) => ({
      ...prev,
      serviceType: type,
      buildCommand: buildCmd,
      startCommand: startCmd,
      internalPort: port,
    }));
    setStep("configure");
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Project name is required";
    if (!formData.githubUrl.trim()) newErrors.githubUrl = "GitHub URL is required";
    if (!formData.githubUrl.startsWith("https://github.com/")) {
      newErrors.githubUrl = "Must be a valid GitHub repository URL";
    }
    if (formData.serviceType === "python" && (!formData.startCommand || !formData.startCommand.trim())) {
      newErrors.startCommand = "Start command is required for Python projects";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleEnvPaste = (text) => {
    const lines = text.split("\n");
    const newEnvVars = [...formData.envVars];
    
    lines.forEach(line => {
      if (line.includes("=") && !line.startsWith("#") && line.trim() !== "") {
        const [key, ...rest] = line.split("=");
        const k = key.trim();
        const v = rest.join("=").trim();
        
        // Update existing or add new
        const existingIndex = newEnvVars.findIndex(e => e.key === k);
        if (existingIndex > -1) {
          newEnvVars[existingIndex].value = v;
        } else {
          newEnvVars.push({ key: k, value: v });
        }
      }
    });

    setFormData({ ...formData, envVars: newEnvVars });
    setShowPaste(false);
    toast.success("Environment variables imported");
  };

  const handleAddEnvVar = () => {
    setFormData({
      ...formData,
      envVars: [...formData.envVars, { key: "", value: "" }],
    });
  };

  const handleRemoveEnvVar = (index) => {
    const newEnvVars = [...formData.envVars];
    newEnvVars.splice(index, 1);
    setFormData({ ...formData, envVars: newEnvVars });
  };

  const handleEnvVarChange = (index, field, value) => {
    const newEnvVars = [...formData.envVars];
    newEnvVars[index][field] = value;
    setFormData({ ...formData, envVars: newEnvVars });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) {
      setErrors({ ...errors, [name]: null });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const data = await projectService.deploy(formData);
      toast.success("Deployment initiated!");
      if (onProjectCreated) onProjectCreated(data);
    } catch (err) {
      // Error is handled by axios interceptor toast
    } finally {
      setLoading(false);
    }
  };

  if (step === "select") {
    return (
      <div className="py-12 px-4 sm:px-6 lg:px-8 text-center max-w-5xl mx-auto font-sans animate-in fade-in duration-300">
        <div className="space-y-4 max-w-xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white font-['Outfit']">
            What are you building?
          </h2>
          <p className="text-sm text-zinc-400 font-['Outfit']">
            Choose a service type to get started — you can change this later.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              id: "static",
              label: "Static Site",
              desc: "React, Vue, Vite, plain HTML, or any frontend that builds to static assets.",
              icon: <Globe className="h-8 w-8 text-[#0057FF]" />,
              color: "hover:border-[#0057FF]/40 hover:shadow-[0_0_20px_rgba(0,87,255,0.15)]",
            },
            {
              id: "node",
              label: "Node.js Server",
              desc: "Express, Fastify, NestJS, or any custom JavaScript/TypeScript backend server.",
              icon: <Server className="h-8 w-8 text-emerald-400" />,
              color: "hover:border-emerald-500/40 hover:shadow-[0_0_20px_rgba(16,185,129,0.15)]",
            },
            {
              id: "nextjs",
              label: "Next.js App",
              desc: "Full-stack Next.js applications with built-in server-side rendering and API routes.",
              icon: <Layers className="h-8 w-8 text-violet-400" />,
              color: "hover:border-violet-500/40 hover:shadow-[0_0_20px_rgba(139,92,246,0.15)]",
            },
            {
              id: "python",
              label: "Python App",
              desc: "Flask, FastAPI, Django, or custom Python scripts and services.",
              icon: <Terminal className="h-8 w-8 text-yellow-400" />,
              color: "hover:border-yellow-500/40 hover:shadow-[0_0_20px_rgba(234,179,8,0.15)]",
            },
          ].map((type) => (
            <div
              key={type.id}
              onClick={() => handleServiceTypeChange(type.id)}
              className={`group cursor-pointer rounded-none border border-white/5 bg-[#09090b]/40 p-8 text-left transition-all duration-300 flex flex-col justify-between h-64 ${type.color} hover:-translate-y-1`}
            >
              <div className="space-y-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-none bg-white/[0.02] border border-white/[0.05] group-hover:bg-white/[0.04] transition-all">
                  {type.icon}
                </div>
                <h3 className="text-lg font-bold text-white font-['Outfit']">
                  {type.label}
                </h3>
                <p className="text-xs text-zinc-500 font-['Outfit'] leading-relaxed">
                  {type.desc}
                </p>
              </div>
              <div className="text-xs font-bold text-[#0057FF] flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity mt-4 font-['Outfit']">
                Configure service <ChevronRight className="h-3.5 w-3.5" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16 text-xs text-zinc-600 font-['Outfit']">
          Not sure? <span className="text-zinc-500 cursor-pointer underline hover:text-zinc-400 font-bold" onClick={() => handleServiceTypeChange("static")}>Static Site</span> is a good default for most frontend projects.
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 animate-in fade-in duration-300">
      <button
        type="button"
        onClick={resetForm}
        className="flex items-center gap-2 text-xs font-bold text-zinc-400 hover:text-white transition-colors font-['Outfit'] uppercase tracking-widest self-start"
      >
        <ArrowLeft className="h-4 w-4" /> Back to service types
      </button>

      <div className="overflow-hidden rounded-none border border-white/[0.06] bg-[#09090b]/40 shadow-2xl backdrop-blur-xl hover:border-[#0057FF]/20 transition-all duration-300 font-sans">
        <div className="border-b border-white/[0.06] bg-zinc-950/20 px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-3 text-xl font-bold text-white font-['Outfit']">
              <div className="flex h-10 w-10 items-center justify-center rounded-none bg-[#0057FF]/10 border border-[#0057FF]/20 text-[#0057FF]">
                <Rocket className="h-5 w-5" />
              </div>
              Configure Web Service
            </h2>
            <p className="mt-1 text-xs text-zinc-500 font-['Outfit'] tracking-wide">Configure your deployment settings below.</p>
          </div>
          
          <div className="flex items-center gap-3 self-start sm:self-center border border-white/5 bg-white/[0.02] px-4 py-2">
            <span className="text-xs font-bold text-zinc-300 font-['Outfit'] flex items-center gap-1.5">
              {formData.serviceType === "static" && "🌐 Static Site"}
              {formData.serviceType === "node" && "🟢 Node.js Server"}
              {formData.serviceType === "nextjs" && "▲ Next.js App"}
              {formData.serviceType === "python" && "🐍 Python App"}
            </span>
            <span className="text-zinc-700">|</span>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-[#0057FF] hover:underline cursor-pointer font-['Outfit'] uppercase tracking-wider bg-transparent border-0 p-0"
            >
              Change
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-12">
          {/* 1. Source Section */}
          <div className="space-y-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0057FF] font-['Outfit'] flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0057FF]" /> 1. Source
          </h3>
          
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Project Name */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">Project Name</label>
              <input
                type="text"
                name="name"
                placeholder="my-awesome-app"
                value={formData.name}
                onChange={handleChange}
                className={`w-full rounded-none border bg-zinc-950/50 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-2 ${
                  errors.name ? "border-red-500/50 focus:ring-red-500/20" : "border-white/10 focus:border-[#0057FF]/50 focus:ring-[#0057FF]/10"
                }`}
              />
              {errors.name && <p className="text-xs text-red-400 font-['Outfit']">{errors.name}</p>}
            </div>

            {/* GitHub URL */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">
                <GitBranch className="h-3.5 w-3.5" /> GitHub Repository URL
              </label>
              <input
                type="url"
                name="githubUrl"
                placeholder="https://github.com/username/repo"
                value={formData.githubUrl}
                onChange={handleChange}
                className={`w-full rounded-none border bg-zinc-950/50 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-2 ${
                  errors.githubUrl ? "border-red-500/50 focus:ring-red-500/20" : "border-white/10 focus:border-[#0057FF]/50 focus:ring-[#0057FF]/10"
                }`}
              />
              {errors.githubUrl && <p className="text-xs text-red-400 font-['Outfit']">{errors.githubUrl}</p>}
            </div>
          </div>
        </div>

        {/* 2. Configuration Section */}
        <div className="space-y-6 pt-6 border-t border-white/5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0057FF] font-['Outfit'] flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0057FF]" /> 2. Configuration
          </h3>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Root Directory */}
            <div className="space-y-2 col-span-1 md:col-span-2">
              <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">
                <Folder className="h-3.5 w-3.5" /> Root Directory / Output Dir
              </label>
              <input
                type="text"
                name="rootDir"
                placeholder="/"
                value={formData.rootDir}
                onChange={handleChange}
                className="w-full rounded-none border border-white/10 bg-zinc-950/50 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/50 focus:outline-none focus:ring-2 focus:ring-[#0057FF]/10"
              />
            </div>

            {/* Conditional Input Fields */}
            {formData.serviceType === "static" && (
              <div className="space-y-2 col-span-1 md:col-span-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">Build Command</label>
                <input
                  type="text"
                  name="buildCommand"
                  placeholder="npm run build"
                  value={formData.buildCommand}
                  onChange={handleChange}
                  className="w-full rounded-none border border-white/10 bg-zinc-950/50 p-4 font-mono text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/50 focus:outline-none focus:ring-2 focus:ring-[#0057FF]/10"
                />
                <p className="text-xs text-zinc-500 font-['Outfit']">Optional. Leave empty to serve static files directly without compilation.</p>
              </div>
            )}

            {formData.serviceType === "node" && (
              <>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">Build Command</label>
                  <input
                    type="text"
                    name="buildCommand"
                    placeholder="npm install"
                    value={formData.buildCommand}
                    onChange={handleChange}
                    className="w-full rounded-none border border-white/10 bg-zinc-950/50 p-4 font-mono text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/50 focus:outline-none focus:ring-2 focus:ring-[#0057FF]/10"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">Start Command</label>
                  <input
                    type="text"
                    name="startCommand"
                    placeholder="node index.js"
                    value={formData.startCommand}
                    onChange={handleChange}
                    className="w-full rounded-none border border-white/10 bg-zinc-950/50 p-4 font-mono text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/50 focus:outline-none focus:ring-2 focus:ring-[#0057FF]/10"
                  />
                </div>

                <div className="col-span-1 md:col-span-2 text-xs text-zinc-400 font-['Outfit'] bg-zinc-950/40 p-4 border border-white/5 rounded-none space-y-1">
                  <span className="font-bold text-amber-500/90">ℹ️ Deployment Note:</span>
                  <p>
                    Building a full-stack app? Make sure your Build Command also builds your frontend (e.g. <code className="text-[#0057FF]">npm install && cd frontend && npm install && npm run build && cd ..</code>), and your server code serves the built files (e.g. via express.static).
                  </p>
                </div>

                <div className="col-span-1 md:col-span-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="text-xs font-bold text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5"
                  >
                    <span className="text-[10px]">{showAdvanced ? "▼" : "▶"}</span> ADVANCED SETTINGS
                  </button>
                  {showAdvanced && (
                    <div className="mt-4 p-4 border border-white/5 bg-zinc-950/20 rounded-none space-y-4 animate-in fade-in slide-in-from-top-1 duration-200">
                      <div className="space-y-2 max-w-xs">
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">Internal Port</label>
                        <input
                          type="number"
                          name="internalPort"
                          placeholder="3000"
                          value={formData.internalPort}
                          onChange={handleChange}
                          className="w-full rounded-none border border-white/10 bg-zinc-950/50 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/50 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {formData.serviceType === "nextjs" && (
              <div className="col-span-1 md:col-span-2 text-xs text-zinc-400 font-['Outfit'] bg-zinc-950/40 p-5 border border-white/5 rounded-none">
                <span className="font-bold text-[#0057FF]">Next.js Convention:</span>
                <p className="mt-1">
                  Next.js applications are built with <code className="text-zinc-300">npm run build</code> and run with <code className="text-zinc-300">npm start</code> on internal port <code className="text-zinc-300">3000</code>. No additional configuration is required.
                </p>
              </div>
            )}

            {formData.serviceType === "python" && (
              <>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">Framework Preset</label>
                  <select
                    value={pythonPreset}
                    onChange={(e) => handlePresetChange(e.target.value)}
                    className="w-full rounded-none border border-white/10 bg-zinc-950/50 p-4 text-sm text-white focus:border-[#0057FF]/50 focus:outline-none focus:ring-2 focus:ring-[#0057FF]/10 font-sans"
                  >
                    <option value="flask">Flask (Gunicorn)</option>
                    <option value="fastapi">FastAPI (Uvicorn)</option>
                    <option value="django">Django (Gunicorn)</option>
                    <option value="custom">Custom / Other</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">Start Command</label>
                  <input
                    type="text"
                    name="startCommand"
                    placeholder="gunicorn app:app --bind 0.0.0.0:$PORT"
                    value={formData.startCommand || ""}
                    onChange={handleChange}
                    className={`w-full rounded-none border p-4 font-mono text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-2 bg-zinc-950/50 ${
                      errors.startCommand ? "border-red-500/50 focus:ring-red-500/20" : "border-white/10 focus:border-[#0057FF]/50 focus:ring-[#0057FF]/10"
                    }`}
                  />
                  {errors.startCommand && <p className="text-xs text-red-400 font-['Outfit']">{errors.startCommand}</p>}
                  <p className="text-xs text-zinc-500 font-['Outfit']">If your entry file isn't app.py/main.py, edit the command above.</p>
                </div>

                <div className="space-y-2 col-span-1 md:col-span-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">Internal Port</label>
                  <input
                    type="number"
                    name="internalPort"
                    placeholder="8000"
                    value={formData.internalPort}
                    onChange={handleChange}
                    className="w-full rounded-none border border-white/10 bg-zinc-950/50 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/50 focus:outline-none focus:ring-2 focus:ring-[#0057FF]/10"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* 3. Environment Variables Section */}
        <div className="space-y-6 pt-6 border-t border-white/5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0057FF] font-['Outfit'] flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0057FF]" /> 3. Environment Variables
              </h3>
              <p className="mt-1 text-xs text-zinc-500 font-['Outfit'] tracking-wide">Securely store secrets and configuration.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowPaste(!showPaste)}
                className="flex items-center gap-1.5 rounded-none bg-zinc-900 border border-white/5 px-4 py-2 text-xs font-bold text-zinc-300 transition-colors hover:bg-zinc-800 font-['Outfit']"
              >
                <FileText className="h-3.5 w-3.5 text-[#0057FF]" /> 
                {showPaste ? "Cancel Paste" : "Paste .env"}
              </button>
              <button
                type="button"
                onClick={handleAddEnvVar}
                className="flex items-center gap-1.5 rounded-none bg-zinc-900 border border-white/5 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-zinc-850 hover:border-[#0057FF]/30 font-['Outfit']"
              >
                <Plus className="h-3.5 w-3.5 text-[#0057FF]" /> Add Variable
              </button>
            </div>
          </div>

          {showPaste && (
            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="relative">
                <textarea
                  autoFocus
                  rows={5}
                  placeholder={"PASTE_YOUR_ENV_FILE_CONTENT_HERE\nPORT=3000\nDATABASE_URL=..."}
                  className="w-full rounded-none border border-[#0057FF]/30 bg-[#0057FF]/5 p-4 font-mono text-sm text-white placeholder-zinc-700 focus:border-[#0057FF]/50 focus:outline-none"
                  onChange={(e) => {
                    if (e.target.value.includes("=")) {
                      handleEnvPaste(e.target.value);
                      e.target.value = "";
                    }
                  }}
                />
              </div>
            </div>
          )}

          {formData.envVars.length > 0 ? (
            <div className="space-y-3">
              {formData.envVars.map((envVar, index) => (
                <div key={index} className="group flex items-center gap-3 animate-in fade-in slide-in-from-left-2 duration-200">
                  <input
                    type="text"
                    placeholder="KEY"
                    value={envVar.key}
                    onChange={(e) => handleEnvVarChange(index, "key", e.target.value)}
                    className="w-1/3 rounded-none border border-white/5 bg-zinc-950/30 p-3 font-mono text-sm text-white placeholder-zinc-700 focus:border-[#0057FF]/30 focus:outline-none"
                  />
                  <div className="text-zinc-700">=</div>
                  <input
                    type="text"
                    placeholder="value"
                    value={envVar.value}
                    onChange={(e) => handleEnvVarChange(index, "value", e.target.value)}
                    className="flex-1 rounded-none border border-white/5 bg-zinc-950/30 p-3 font-mono text-sm text-white placeholder-zinc-700 focus:border-[#0057FF]/30 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveEnvVar(index)}
                    className="rounded-none p-3 text-zinc-500 opacity-0 transition-all hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : !showPaste && (
            <div className="rounded-none border border-white/5 bg-zinc-950/10 py-8 text-center">
              <p className="text-xs text-zinc-600 font-['Outfit']">No environment variables yet.</p>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="mt-12 pt-6 border-t border-white/5">
          <button
            type="submit"
            disabled={loading || (formData.serviceType === "python" && !(formData.startCommand || "").trim())}
            className="group flex w-full items-center justify-center gap-3 rounded-none bg-[#0057FF] border border-[#0057FF] py-4 text-sm font-bold text-white transition-all hover:scale-[1.01] hover:shadow-[0_0_30px_rgba(0,87,255,0.4)] disabled:opacity-50 disabled:grayscale font-['Outfit']"
          >
            {loading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white" />
            ) : (
              <>
                <Rocket className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                Deploy Web Service
                <ChevronRight className="h-4 w-4 opacity-50" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  </div>
  );
}
