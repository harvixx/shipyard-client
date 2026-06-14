import { useState } from "react";
import { 
  Rocket, Plus, Trash2, GitBranch, FileText, ChevronRight, 
  Folder, ArrowLeft, Globe, Server, Layers, Terminal, Sparkles, AlertCircle 
} from "lucide-react";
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
      <div className="py-10 px-4 sm:px-6 lg:px-8 text-center max-w-5xl mx-auto font-sans animate-in fade-in duration-500">
        
        {/* Sleek Breadcrumb / Progress Tracker */}
        <div className="flex items-center justify-center gap-6 mb-12">
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-[#0057FF] text-white text-[10px] font-bold flex items-center justify-center font-mono ring-4 ring-[#0057FF]/10">1</span>
            <span className="text-xs font-bold text-white font-['Outfit'] tracking-wider uppercase">Select Template</span>
          </div>
          <div className="h-px w-12 bg-white/10" />
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-zinc-900 border border-white/10 text-zinc-500 text-[10px] font-bold flex items-center justify-center font-mono">2</span>
            <span className="text-xs font-bold text-zinc-500 font-['Outfit'] tracking-wider uppercase">Configure</span>
          </div>
        </div>

        <div className="space-y-4 max-w-xl mx-auto mb-16">
          <div className="flex items-center justify-center gap-2 text-[#0057FF] text-xs font-black uppercase tracking-[0.2em] font-['DM_Mono']">
            <Sparkles className="h-4 w-4" />
            <span>Launch Pad</span>
          </div>
          <h2 className="text-4xl font-black tracking-tight text-white font-['Outfit']">
            What are you building today?
          </h2>
          <p className="text-sm text-zinc-500 font-['Outfit'] leading-relaxed">
            Select a tailored environment template below to initiate your pipeline deployment.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              id: "static",
              label: "Static Site",
              desc: "React, Vue, Vite, or plain HTML. Optimized for low-latency static delivery.",
              icon: <Globe className="h-6 w-6 text-[#0057FF]" />,
              glowClass: "group-hover:border-[#0057FF]/30 group-hover:shadow-[0_0_30px_rgba(0,87,255,0.08)]",
              iconBg: "bg-[#0057FF]/10 border-[#0057FF]/20 text-[#0057FF]"
            },
            {
              id: "node",
              label: "Node.js Server",
              desc: "Express, Fastify, NestJS, or any custom API backend server processes.",
              icon: <Server className="h-6 w-6 text-emerald-400" />,
              glowClass: "group-hover:border-emerald-500/30 group-hover:shadow-[0_0_30px_rgba(16,185,129,0.08)]",
              iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
            },
            {
              id: "nextjs",
              label: "Next.js App",
              desc: "Full-stack apps utilizing server-side rendering, routing, and api channels.",
              icon: <Layers className="h-6 w-6 text-violet-400" />,
              glowClass: "group-hover:border-violet-500/30 group-hover:shadow-[0_0_30px_rgba(139,92,246,0.08)]",
              iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-400"
            },
            {
              id: "python",
              label: "Python App",
              desc: "Flask, FastAPI, Django, or standalone custom background Python scripts.",
              icon: <Terminal className="h-6 w-6 text-yellow-405" />,
              glowClass: "group-hover:border-yellow-500/30 group-hover:shadow-[0_0_30px_rgba(234,179,8,0.08)]",
              iconBg: "bg-yellow-500/10 border-yellow-500/20 text-yellow-405"
            },
          ].map((type) => (
            <div
              key={type.id}
              onClick={() => handleServiceTypeChange(type.id)}
              className={`group cursor-pointer border border-white/[0.04] bg-[#09090b]/20 p-6 text-left transition-all duration-300 flex flex-col justify-between h-72 hover:bg-[#0a0a0c]/60 hover:-translate-y-1 ${type.glowClass}`}
            >
              <div className="space-y-4">
                <div className={`flex h-12 w-12 items-center justify-center border transition-all duration-300 ${type.iconBg}`}>
                  {type.icon}
                </div>
                <h3 className="text-lg font-bold text-white font-['Outfit'] group-hover:text-[#0057FF] transition-colors">
                  {type.label}
                </h3>
                <p className="text-xs text-zinc-500 font-['Outfit'] leading-relaxed">
                  {type.desc}
                </p>
              </div>
              <div className="text-[10px] font-black uppercase tracking-wider text-[#0057FF] flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-[-4px] group-hover:translate-x-0 font-['Outfit']">
                Start Deploying <ChevronRight className="h-3 w-3" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16 text-xs text-zinc-600 font-['Outfit']">
          Not sure? Default to <span className="text-zinc-400 cursor-pointer underline hover:text-[#0057FF] transition-colors font-bold" onClick={() => handleServiceTypeChange("static")}>Static Site</span> for standard frontend interfaces.
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 animate-in fade-in duration-500 font-sans pb-16">
      
      {/* Sleek Breadcrumb / Progress Tracker */}
      <div className="flex items-center justify-between w-full mb-6">
        <button
          type="button"
          onClick={resetForm}
          className="flex items-center gap-2 text-xs font-bold text-zinc-500 hover:text-white transition-colors font-['Outfit'] uppercase tracking-widest bg-transparent border-0 p-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Back to templates
        </button>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold text-zinc-500 font-mono">1</span>
            <span className="text-[10px] text-zinc-500 font-['Outfit'] uppercase tracking-wider">Select</span>
          </div>
          <ChevronRight className="h-3 w-3 text-zinc-700" />
          <div className="flex items-center gap-1.5">
            <span className="h-4 w-4 rounded-full bg-[#0057FF] text-white text-[9px] font-bold flex items-center justify-center font-mono">2</span>
            <span className="text-[10px] font-bold text-white font-['Outfit'] uppercase tracking-wider">Configure</span>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden border border-white/[0.06] bg-[#09090b]/30 shadow-2xl backdrop-blur-xl">
        {/* Premium Glow Accents */}
        <div className="absolute top-0 right-0 -mr-24 -mt-24 h-48 w-48 rounded-full bg-[#0057FF]/5 blur-3xl pointer-events-none" />
        
        <div className="border-b border-white/[0.06] bg-zinc-950/20 px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative z-1">
          <div>
            <div className="flex items-center gap-2 text-[#0057FF] text-[10px] font-black uppercase tracking-[0.2em] font-['DM_Mono'] mb-1.5">
              <Rocket className="h-3.5 w-3.5" />
              <span>Orchestrator Workspace</span>
            </div>
            <h2 className="text-xl font-bold text-white font-['Outfit']">
              Configure Web Service
            </h2>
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
              className="text-xs font-bold text-[#0057FF] hover:text-[#0057FF]/80 hover:underline cursor-pointer font-['Outfit'] uppercase tracking-wider bg-transparent border-0 p-0"
            >
              Change
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-10 relative z-1">
          
          {/* Section 1: Source */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-white/5 pb-3">
              <div className="flex h-5 w-5 items-center justify-center bg-[#0057FF]/10 text-[#0057FF] border border-[#0057FF]/20 text-[9px] font-mono font-bold">01</div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white font-['Outfit']">
                Source Repository Mappings
              </h3>
            </div>
            
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Project Name */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] block">Project Name</label>
                <input
                  type="text"
                  name="name"
                  placeholder="my-awesome-app"
                  value={formData.name}
                  onChange={handleChange}
                  className={`w-full rounded-none border bg-zinc-950/40 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-1 ${
                    errors.name ? "border-red-500/50 focus:ring-red-500/20" : "border-white/10 focus:border-[#0057FF]/40 focus:ring-[#0057FF]/20"
                  }`}
                />
                {errors.name && (
                  <p className="text-xs text-red-400 font-['Outfit'] flex items-center gap-1 animate-in fade-in">
                    <AlertCircle className="h-3 w-3" /> {errors.name}
                  </p>
                )}
              </div>

              {/* GitHub URL */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] block">
                  <GitBranch className="h-3.5 w-3.5 text-zinc-500" /> GitHub Repository URL
                </label>
                <input
                  type="url"
                  name="githubUrl"
                  placeholder="https://github.com/username/repo"
                  value={formData.githubUrl}
                  onChange={handleChange}
                  className={`w-full rounded-none border bg-zinc-950/40 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-1 ${
                    errors.githubUrl ? "border-red-500/50 focus:ring-red-500/20" : "border-white/10 focus:border-[#0057FF]/40 focus:ring-[#0057FF]/20"
                  }`}
                />
                {errors.githubUrl && (
                  <p className="text-xs text-red-400 font-['Outfit'] flex items-center gap-1 animate-in fade-in">
                    <AlertCircle className="h-3 w-3" /> {errors.githubUrl}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Configuration */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-white/5 pb-3">
              <div className="flex h-5 w-5 items-center justify-center bg-[#0057FF]/10 text-[#0057FF] border border-[#0057FF]/20 text-[9px] font-mono font-bold">02</div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white font-['Outfit']">
                Environment Configuration
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Root Directory */}
              <div className="space-y-2 col-span-1 md:col-span-2">
                <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] block">
                  <Folder className="h-3.5 w-3.5 text-zinc-500" /> Root Directory / Subfolder
                </label>
                <input
                  type="text"
                  name="rootDir"
                  placeholder="/"
                  value={formData.rootDir}
                  onChange={handleChange}
                  className="w-full rounded-none border border-white/10 bg-zinc-950/40 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/40 focus:outline-none focus:ring-1 focus:ring-[#0057FF]/20"
                />
              </div>

              {/* Conditional Configuration Overrides */}
              {formData.serviceType === "static" && (
                <div className="space-y-2 col-span-1 md:col-span-2 animate-in fade-in duration-300">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] block">Build Command</label>
                  <input
                    type="text"
                    name="buildCommand"
                    placeholder="npm run build"
                    value={formData.buildCommand}
                    onChange={handleChange}
                    className="w-full rounded-none border border-white/10 bg-zinc-950/40 p-4 font-mono text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/40 focus:outline-none focus:ring-1 focus:ring-[#0057FF]/20"
                  />
                  <p className="text-[11px] text-zinc-500 font-['Outfit'] leading-relaxed">Optional. Leave empty if your project serves static resources directly without compilation steps.</p>
                </div>
              )}

              {formData.serviceType === "node" && (
                <>
                  <div className="space-y-2 animate-in fade-in duration-300">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] block">Build Command</label>
                    <input
                      type="text"
                      name="buildCommand"
                      placeholder="npm install"
                      value={formData.buildCommand}
                      onChange={handleChange}
                      className="w-full rounded-none border border-white/10 bg-zinc-950/40 p-4 font-mono text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/40 focus:outline-none focus:ring-1 focus:ring-[#0057FF]/20"
                    />
                  </div>

                  <div className="space-y-2 animate-in fade-in duration-300">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] block">Start Command</label>
                    <input
                      type="text"
                      name="startCommand"
                      placeholder="node index.js"
                      value={formData.startCommand}
                      onChange={handleChange}
                      className="w-full rounded-none border border-white/10 bg-zinc-950/40 p-4 font-mono text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/40 focus:outline-none focus:ring-1 focus:ring-[#0057FF]/20"
                    />
                  </div>

                  <div className="col-span-1 md:col-span-2 text-xs text-zinc-400 font-['Outfit'] bg-zinc-950/40 p-4 border border-white/5 rounded-none space-y-1">
                    <span className="font-bold text-amber-500/90 flex items-center gap-1.5 font-['DM_Mono'] text-[10px] uppercase tracking-wider">
                      ⚠️ Deployment Convention
                    </span>
                    <p className="text-zinc-500 leading-relaxed">
                      For full-stack layouts, configure your Build Command to also compile assets (e.g. <code className="text-[#0057FF] font-mono">npm install && cd frontend && npm install && npm run build && cd ..</code>), and configure your server process to serve those static assets.
                    </p>
                  </div>

                  <div className="col-span-1 md:col-span-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAdvanced(!showAdvanced)}
                      className="text-xs font-bold text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5 font-['Outfit'] tracking-wide"
                    >
                      <span className="text-[9px] transition-transform duration-200">{showAdvanced ? "▼" : "▶"}</span> ADVANCED CONFIGURATION
                    </button>
                    {showAdvanced && (
                      <div className="mt-4 p-4 border border-white/5 bg-zinc-950/20 rounded-none space-y-4 animate-in fade-in slide-in-from-top-1 duration-200">
                        <div className="space-y-2 max-w-xs">
                          <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] block">Internal Port</label>
                          <input
                            type="number"
                            name="internalPort"
                            placeholder="3000"
                            value={formData.internalPort}
                            onChange={handleChange}
                            className="w-full rounded-none border border-white/10 bg-zinc-950/40 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/40 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {formData.serviceType === "nextjs" && (
                <div className="col-span-1 md:col-span-2 text-xs text-zinc-400 font-['Outfit'] bg-zinc-950/40 p-5 border border-white/5 rounded-none space-y-1.5 animate-in fade-in duration-300">
                  <span className="font-bold text-[#0057FF] font-['DM_Mono'] text-[10px] uppercase tracking-wider">▲ Next.js Build Pipeline</span>
                  <p className="text-zinc-500 leading-relaxed">
                    Next.js applications undergo compilation using <code className="text-zinc-300 font-mono">npm run build</code> and run with <code className="text-zinc-300 font-mono">npm start</code>. Default internal port binding is set to <code className="text-zinc-300 font-mono">3000</code>.
                  </p>
                </div>
              )}

              {formData.serviceType === "python" && (
                <>
                  <div className="space-y-2 animate-in fade-in duration-300">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] block">Framework Preset</label>
                    <select
                      value={pythonPreset}
                      onChange={(e) => handlePresetChange(e.target.value)}
                      className="w-full rounded-none border border-white/10 bg-zinc-950/40 p-4 text-sm text-white focus:border-[#0057FF]/40 focus:outline-none focus:ring-1 focus:ring-[#0057FF]/20 font-sans"
                    >
                      <option value="flask">Flask (Gunicorn)</option>
                      <option value="fastapi">FastAPI (Uvicorn)</option>
                      <option value="django">Django (Gunicorn)</option>
                      <option value="custom">Custom / Other</option>
                    </select>
                  </div>

                  <div className="space-y-2 animate-in fade-in duration-300">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] block">Start Command</label>
                    <input
                      type="text"
                      name="startCommand"
                      placeholder="gunicorn app:app --bind 0.0.0.0:$PORT"
                      value={formData.startCommand || ""}
                      onChange={handleChange}
                      className={`w-full rounded-none border p-4 font-mono text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-1 bg-zinc-950/40 ${
                        errors.startCommand ? "border-red-500/50 focus:ring-red-500/20" : "border-white/10 focus:border-[#0057FF]/40 focus:ring-[#0057FF]/20"
                      }`}
                    />
                    {errors.startCommand && (
                      <p className="text-xs text-red-400 font-['Outfit'] flex items-center gap-1 animate-in fade-in">
                        <AlertCircle className="h-3 w-3" /> {errors.startCommand}
                      </p>
                    )}
                    <p className="text-[11px] text-zinc-500 font-['Outfit']">If your entry file deviates from app.py or main.py, update the command above.</p>
                  </div>

                  <div className="space-y-2 col-span-1 md:col-span-2 animate-in fade-in duration-300">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] block">Internal Port</label>
                    <input
                      type="number"
                      name="internalPort"
                      placeholder="8000"
                      value={formData.internalPort}
                      onChange={handleChange}
                      className="w-full rounded-none border border-white/10 bg-zinc-950/40 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:border-[#0057FF]/40 focus:outline-none focus:ring-1 focus:ring-[#0057FF]/20"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Section 3: Environment Variables */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-white/5 pb-3">
              <div className="flex h-5 w-5 items-center justify-center bg-[#0057FF]/10 text-[#0057FF] border border-[#0057FF]/20 text-[9px] font-mono font-bold">03</div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white font-['Outfit']">
                Environment Variables configuration
              </h3>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-zinc-500 font-['Outfit'] leading-relaxed">
                Inject runtime parameters, cryptography credentials, and connection constants securely.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPaste(!showPaste)}
                  className="flex items-center gap-1.5 rounded-none bg-zinc-900 border border-white/5 px-4 py-2 text-xs font-bold text-zinc-300 transition-colors hover:bg-zinc-800 font-['Outfit'] cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-[#0057FF]" /> 
                  {showPaste ? "Cancel" : "Import .env"}
                </button>
                <button
                  type="button"
                  onClick={handleAddEnvVar}
                  className="flex items-center gap-1.5 rounded-none bg-zinc-900 border border-white/5 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-zinc-800 hover:border-[#0057FF]/30 font-['Outfit'] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[#0057FF]" /> Add Key
                </button>
              </div>
            </div>

            {showPaste && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="relative border border-[#0057FF]/20 bg-zinc-950/40 p-4">
                  <span className="absolute right-3 top-3 text-[9px] font-black uppercase tracking-widest text-[#0057FF] font-['DM_Mono'] pointer-events-none">Import Mode</span>
                  <textarea
                    autoFocus
                    rows={5}
                    placeholder={"PASTE_YOUR_ENV_FILE_CONTENT_HERE\nPORT=3000\nDATABASE_URL=..."}
                    className="w-full bg-transparent p-2 font-mono text-xs text-zinc-300 placeholder-zinc-700 border-0 focus:outline-none focus:ring-0 leading-relaxed resize-none"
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
                  <div key={index} className="group flex items-center gap-3 animate-in fade-in slide-in-from-left-2 duration-250">
                    <input
                      type="text"
                      placeholder="KEY"
                      value={envVar.key}
                      onChange={(e) => handleEnvVarChange(index, "key", e.target.value)}
                      className="w-1/3 rounded-none border border-white/5 bg-zinc-950/20 p-3 font-mono text-sm text-white placeholder-zinc-700 focus:border-[#0057FF]/30 focus:outline-none transition-all"
                    />
                    <div className="text-zinc-700 font-mono">=</div>
                    <input
                      type="text"
                      placeholder="value"
                      value={envVar.value}
                      onChange={(e) => handleEnvVarChange(index, "value", e.target.value)}
                      className="flex-1 rounded-none border border-white/5 bg-zinc-950/20 p-3 font-mono text-sm text-white placeholder-zinc-700 focus:border-[#0057FF]/30 focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveEnvVar(index)}
                      className="rounded-none p-3 text-zinc-500 opacity-0 transition-all hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : !showPaste && (
              <div className="rounded-none border border-white/[0.04] bg-zinc-950/10 py-10 text-center">
                <p className="text-xs text-zinc-600 font-['Outfit']">No environment variables configured yet.</p>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="mt-12 pt-6 border-t border-white/5">
            <button
              type="submit"
              disabled={loading || (formData.serviceType === "python" && !(formData.startCommand || "").trim())}
              className="group flex w-full items-center justify-center gap-3 rounded-none bg-[#0057FF] border border-[#0057FF] py-4 text-sm font-bold text-white transition-all hover:scale-[1.01] hover:shadow-[0_0_40px_rgba(0,87,255,0.35)] disabled:opacity-50 disabled:grayscale font-['Outfit'] cursor-pointer"
            >
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white" />
              ) : (
                <>
                  <Rocket className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  Deploy Web Service
                  <ChevronRight className="h-4 w-4 opacity-50 transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
