import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Terminal, Activity, Link as LinkIcon, Trash2, Square, ArrowLeft, RefreshCcw, History, Rocket, RotateCcw, GitBranch, Play, Sliders, Lock, Cpu, Plus, Edit2 } from "lucide-react";
import projectService from "../api/services/projectService";
import { useProjectLogs } from "../hooks/useProjectLogs";
import PageTransition from "../components/common/PageTransition";
import { getAccessToken } from "../api/axios";
import Modal from "../components/common/Modal";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState("logs");
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [isStopping, setIsStopping] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRedeploying, setIsRedeploying] = useState(false);
  const [isResuming, setIsResuming] = useState(false);
  const [rollbackId, setRollbackId] = useState(null);
  
  // Env variables state
  const [envVars, setEnvVars] = useState([]);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [editingIndex, setEditingIndex] = useState(-1);
  const [editKey, setEditKey] = useState("");
  const [editValue, setEditValue] = useState("");
  const [envChanged, setEnvChanged] = useState(false);
  const [savingEnv, setSavingEnv] = useState(false);

  // Settings state
  const [rootDir, setRootDir] = useState("");
  const [buildCommand, setBuildCommand] = useState("");
  const [startCommand, setStartCommand] = useState("");
  const [internalPort, setInternalPort] = useState("");
  const [updatingConfig, setUpdatingConfig] = useState(false);

  // Metrics state
  const [cpu, setCpu] = useState(0);
  const [memory, setMemory] = useState(0);
  const [networkIn, setNetworkIn] = useState(0);
  const [networkOut, setNetworkOut] = useState(0);

  const { logs, status, publicUrl, error, setStatus } = useProjectLogs(id);
  const logsEndRef = useRef(null);
  const terminalContainerRef = useRef(null);

  useEffect(() => {
    fetchProject();
    fetchHistory();
  }, [id]);

  const fetchProject = async () => {
    try {
      const data = await projectService.getById(id);
      if (data) {
        setProject(data);
        setEnvVars(data.envVars || []);
        setRootDir(data.rootDir || "");
        setBuildCommand(data.buildCommand || "");
        setStartCommand(data.startCommand || "");
        setInternalPort(data.internalPort || "");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHistory = async () => {
    try {
      const data = await projectService.getHistory(id);
      setHistory(data);
    } catch (err) {
      console.error(err);
    }
  };

  // Real-time telemetry updates using SSE EventSource
  useEffect(() => {
    if (status !== "live") {
      setCpu(0);
      setMemory(0);
      setNetworkIn(0);
      setNetworkOut(0);
      return;
    }

    const token = getAccessToken();
    const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
    const eventSource = new EventSource(`${baseUrl}/api/projects/${id}/metrics?token=${token}`);

    eventSource.addEventListener("metrics", (event) => {
      try {
        const data = JSON.parse(event.data);
        setCpu(data.cpu);
        setMemory(data.memory);
        setNetworkIn(data.networkIn);
        setNetworkOut(data.networkOut);
      } catch (err) {
        console.error("Error parsing metrics event:", err);
      }
    });

    eventSource.addEventListener("error", (event) => {
      console.error("Metrics EventSource connection error:", event);
      eventSource.close();
    });

    return () => {
      eventSource.close();
    };
  }, [status, id]);

  const handleAddEnv = () => {
    if (!newKey.trim() || !newValue.trim()) {
      toast.error("Both Key and Value are required");
      return;
    }
    if (envVars.some(ev => ev.key === newKey.trim())) {
      toast.error("Variable key already exists");
      return;
    }
    setEnvVars([...envVars, { key: newKey.trim().toUpperCase().replace(/[^A-Z0-9_]/g, ""), value: newValue.trim() }]);
    setNewKey("");
    setNewValue("");
    setIsAdding(false);
    setEnvChanged(true);
  };

  const handleDeleteEnv = (index) => {
    setEnvVars(envVars.filter((_, i) => i !== index));
    setEnvChanged(true);
  };

  const handleStartEditEnv = (index) => {
    setEditingIndex(index);
    setEditKey(envVars[index].key);
    setEditValue(envVars[index].value);
  };

  const handleSaveEditEnv = (index) => {
    if (!editKey.trim() || !editValue.trim()) {
      toast.error("Both Key and Value are required");
      return;
    }
    const updated = [...envVars];
    updated[index] = { key: editKey.trim().toUpperCase().replace(/[^A-Z0-9_]/g, ""), value: editValue.trim() };
    setEnvVars(updated);
    setEditingIndex(-1);
    setEnvChanged(true);
  };

  const handleSaveEnvVars = async () => {
    setSavingEnv(true);
    try {
      await projectService.update(id, { envVars });
      toast.success("Environment variables saved!");
      setEnvChanged(false);
      fetchProject();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save environment variables");
    } finally {
      setSavingEnv(false);
    }
  };

  const handleUpdateConfig = async (e) => {
    e.preventDefault();
    setUpdatingConfig(true);
    try {
      await projectService.update(id, {
        rootDir,
        buildCommand,
        startCommand,
        internalPort: parseInt(internalPort, 10) || null
      });
      toast.success("Service configuration updated!");
      fetchProject();
    } catch (err) {
      console.error(err);
      toast.error("Failed to update service configuration");
    } finally {
      setUpdatingConfig(false);
    }
  };

  useEffect(() => {
    if (terminalContainerRef.current) {
      const container = terminalContainerRef.current;
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth"
      });
    }
  }, [logs]);

  const handleStop = async () => {
    setIsStopping(true);
    try {
      await projectService.suspend(id);
      setStatus("stopped");
      toast.success("Service suspended");
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setIsStopping(false);
    }
  };

  const handleResume = async () => {
    setIsResuming(true);
    try {
      await projectService.resume(id);
      setStatus("live");
      toast.success("Service resumed");
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setIsResuming(false);
    }
  };

  const handleRedeploy = async () => {
    setIsRedeploying(true);
    try {
      await projectService.redeploy(id);
      toast.success("Redeployment started");
      setStatus("building");
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setIsRedeploying(false);
    }
  };

  const handleRollback = async (deploymentId) => {
    setRollbackId(deploymentId);
    try {
      await projectService.rollback(id, deploymentId);
      toast.success("Rollback initiated");
      setStatus("rolling back");
      fetchHistory();
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setRollbackId(null);
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmName !== (project?.name || "")) return;
    setIsDeleting(true);
    try {
      await projectService.delete(id);
      toast.success("Service deleted");
      navigate("/dashboard");
    } catch (err) {
      // Error handled by interceptor
    } finally {
      setIsDeleting(false);
      setIsDeleteModalOpen(false);
      setDeleteConfirmName("");
    }
  };

  const getLogStyle = (msg) => {
    if (msg.includes("[ERROR]")) return "text-red-400 font-bold bg-red-500/10 px-1 rounded";
    if (msg.includes("[SYSTEM]")) return "text-[#0057FF] font-bold bg-[#0057FF]/10 px-1 rounded";
    if (msg.includes("[APP]")) return "text-cyan-400 font-bold bg-cyan-500/10 px-1 rounded";
    if (msg.toLowerCase().includes("success") || msg.toLowerCase().includes("live")) return "text-green-400 font-medium";
    return "text-zinc-300";
  };

  const getStatusStyles = (s) => {
    switch (s) {
      case "live": return "text-green-400 bg-green-500/10 border-green-500/20 shadow-[0_0_20px_rgba(34,197,94,0.15)] font-['DM_Mono']";
      case "failed": return "text-red-400 bg-red-500/10 border-red-500/20 shadow-[0_0_20px_rgba(239,68,68,0.15)] font-['DM_Mono']";
      case "stopped": return "text-zinc-400 bg-zinc-500/10 border-zinc-500/20 font-['DM_Mono']";
      case "queued": return "text-yellow-400 bg-yellow-500/10 border-yellow-500/20 animate-pulse font-['DM_Mono']";
      default: return "text-[#0057FF] bg-[#0057FF]/10 border-[#0057FF]/20 animate-pulse shadow-[0_0_20px_rgba(0,87,255,0.15)] font-['DM_Mono']";
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto flex h-full max-w-6xl flex-col space-y-10 font-sans">
        {/* Header */}
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => navigate("/dashboard")}
              className="group rounded-none border border-white/5 bg-[#09090b]/40 p-4 transition-all hover:bg-zinc-950 hover:border-[#0057FF]/30 hover:scale-105 active:scale-95 backdrop-blur-xl shadow-2xl"
            >
              <ArrowLeft className="h-5 w-5 text-zinc-400 transition-colors group-hover:text-white" />
            </button>
            <div>
              <div className="flex items-center gap-4">
                <h1 className="text-4xl font-black tracking-tight text-white font-['Outfit']">
                  {project?.name || "Loading..."}
                </h1>
                <span className={`rounded-none border px-4 py-1.5 text-[9px] font-black uppercase tracking-[0.25em] ${getStatusStyles(status)}`}>
                  {status}
                </span>
              </div>
              {project?.githubUrl && (
                <p className="mt-2 font-mono text-xs text-zinc-500 flex items-center gap-2">
                  <GitBranch className="h-3.5 w-3.5" />
                  {project.githubUrl.replace("https://github.com/", "")}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {(publicUrl || project?.publicUrl) && status === "live" && (
              <a 
                href={publicUrl || project.publicUrl} 
                target="_blank" 
                rel="noreferrer"
                className="flex items-center gap-2 rounded-none bg-[#0057FF] border border-[#0057FF] px-6 py-3 text-sm font-bold text-white transition-all hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(0,87,255,0.4)] active:scale-[0.98] font-['Outfit']"
              >
                <LinkIcon className="h-4 w-4" />
                Open Live Site
              </a>
            )}
            <button 
              onClick={handleRedeploy}
              disabled={isRedeploying || status === "building"}
              className="flex items-center gap-2 rounded-none bg-zinc-900 border border-white/10 px-6 py-3 text-sm font-bold text-white transition-all hover:border-[#0057FF]/30 hover:bg-zinc-850 hover:text-white disabled:opacity-50 font-['Outfit']"
            >
              {isRedeploying ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4 text-[#0057FF]" />}
              Redeploy
            </button>
            {status === "stopped" ? (
              <button 
                onClick={handleResume}
                disabled={isResuming || status === "resuming"}
                className="flex items-center gap-2 rounded-none bg-zinc-900 border border-white/10 px-6 py-3 text-sm font-bold text-white transition-all hover:border-[#0057FF]/30 hover:bg-zinc-850 hover:text-white disabled:opacity-50 font-['Outfit']"
              >
                {isResuming ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 text-[#0057FF]" />}
                Resume
              </button>
            ) : (
              <button 
                onClick={handleStop}
                disabled={isStopping || status === "stopped" || status === "building" || status === "rolling back"}
                className="flex items-center gap-2 rounded-none bg-zinc-900 border border-white/10 px-6 py-3 text-sm font-bold text-white transition-all hover:border-[#0057FF]/30 hover:bg-zinc-850 hover:text-white disabled:opacity-50 font-['Outfit']"
              >
                {isStopping ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4 text-orange-400" />}
                Suspend
              </button>
            )}
            <button 
              onClick={() => {
                setDeleteConfirmName("");
                setIsDeleteModalOpen(true);
              }}
              className="flex items-center gap-2 rounded-none border border-red-500/10 bg-red-500/5 px-6 py-3 text-sm font-bold text-red-400 transition-all hover:bg-red-500/20 hover:border-red-500/30 font-['Outfit']"
            >
              <Trash2 className="h-4 w-4" />
              Remove
            </button>
          </div>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-none border border-yellow-500/10 bg-yellow-500/5 p-5 text-sm text-yellow-500 backdrop-blur-md font-['Outfit']"
          >
            {error}
          </motion.div>
        )}

        <div className="flex border-b border-white/5 px-2">
          {[
            { id: "logs", label: "Runtime Logs", icon: Terminal },
            { id: "history", label: "Deployment History", icon: History },
            { id: "env", label: "Env Variables", icon: Lock },
            { id: "settings", label: "Settings", icon: Sliders },
            { id: "metrics", label: "Metrics", icon: Cpu },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-4 text-sm font-bold font-['Outfit'] tracking-wide transition-all relative ${
                activeTab === tab.id ? "text-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="activeTab" 
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0057FF] rounded-none" 
                />
              )}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {activeTab === "logs" ? (
              <motion.div 
                key="logs"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                className="flex h-[600px] flex-col overflow-hidden rounded-none border border-white/[0.06] bg-[#09090b]/40 shadow-2xl backdrop-blur-3xl hover:border-[#0057FF]/20 transition-all duration-300"
              >
                <div className="flex items-center justify-between border-b border-white/[0.06] bg-zinc-950/20 px-8 py-5">
                  <div className="flex items-center gap-4">
                    <div className="flex gap-2">
                      <div className="h-3 w-3 rounded-none bg-red-500/20 border border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.15)]" />
                      <div className="h-3 w-3 rounded-none bg-yellow-500/20 border border-yellow-500/30 shadow-[0_0_10px_rgba(234,179,8,0.15)]" />
                      <div className="h-3 w-3 rounded-none bg-green-500/20 border border-green-500/30 shadow-[0_0_10px_rgba(34,197,94,0.15)]" />
                    </div>
                    <div className="h-5 w-px bg-white/10 mx-2" />
                    <span className="text-[9px] font-black tracking-[0.25em] text-zinc-500 uppercase font-['DM_Mono']">Live Stream</span>
                  </div>
                  {status !== "stopped" && status !== "failed" && status !== "live" && (
                    <div className="flex items-center gap-3 rounded-none bg-[#0057FF]/10 px-4 py-1.5 border border-[#0057FF]/20">
                      <span className="text-[9px] font-black text-[#0057FF] uppercase tracking-widest animate-pulse-soft font-['DM_Mono']">Processing...</span>
                      <Activity className="h-3.5 w-3.5 text-[#0057FF] animate-spin" />
                    </div>
                  )}
                </div>
                
                <div ref={terminalContainerRef} className="flex-1 overflow-y-auto p-8 font-mono text-[13px] leading-relaxed selection:bg-[#0057FF]/30 custom-scrollbar">
                  {logs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-zinc-700">
                      <div className="mb-6 h-1 w-32 overflow-hidden rounded-none bg-zinc-950 border border-white/5">
                        <div className="h-full w-1/2 animate-[loading_2s_infinite] bg-zinc-800" />
                      </div>
                      <p className="animate-pulse font-bold tracking-tight text-zinc-600 font-['Outfit']">Syncing log stream...</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {logs.map((log, i) => (
                        <div key={i} className="group flex gap-6 rounded-none px-3 py-1 transition-colors hover:bg-[#0057FF]/5">
                          <span className="w-24 flex-shrink-0 select-none font-bold text-zinc-600 transition-colors group-hover:text-zinc-500">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                          <span className={`break-all ${getLogStyle(log.message)}`}>
                            {log.message}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ) : activeTab === "history" ? (
              <motion.div 
                key="history"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                className="rounded-none border border-white/[0.06] bg-[#09090b]/40 backdrop-blur-xl overflow-hidden shadow-2xl hover:border-[#0057FF]/20 transition-all duration-300"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/[0.06] bg-zinc-950/20 text-[9px] font-black uppercase tracking-[0.25em] text-zinc-500 font-['DM_Mono']">
                        <th className="px-8 py-5">Deployment ID</th>
                        <th className="px-8 py-5">Status</th>
                        <th className="px-8 py-5">Date</th>
                        <th className="px-8 py-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                      {history.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="py-20 text-center text-zinc-600 font-bold font-['Outfit']">No history found.</td>
                        </tr>
                      ) : (
                        history.map((dep) => (
                          <tr key={dep._id} className="group transition-all duration-200 hover:bg-[#0057FF]/5">
                            <td className="px-8 py-6">
                              <div className="flex items-center gap-3">
                                <div className="h-2 w-2 rounded-none" />
                                <span className="font-mono text-sm text-zinc-300">{dep._id.slice(-8)}</span>
                                {dep.isCurrent && (
                                  <span className="rounded-none bg-[#0057FF]/10 px-2 py-0.5 text-[9px] font-black text-[#0057FF] uppercase tracking-wider ring-1 ring-inset ring-[#0057FF]/20 font-['DM_Mono']">Active</span>
                                )}
                              </div>
                            </td>
                            <td className="px-8 py-6">
                              <span className={`text-[9px] font-black uppercase tracking-[0.2em] font-['DM_Mono'] ${
                                dep.status === "success" ? "text-green-400" : "text-red-400"
                              }`}>
                                {dep.status}
                              </span>
                            </td>
                            <td className="px-8 py-6 text-sm text-zinc-500 font-medium font-['Outfit']">
                              {new Date(dep.createdAt).toLocaleString()}
                            </td>
                            <td className="px-8 py-6 text-right">
                              {!dep.isCurrent && (
                                <button
                                  onClick={() => handleRollback(dep._id)}
                                  disabled={rollbackId === dep._id}
                                  className="inline-flex items-center gap-2 rounded-none bg-zinc-900 border border-white/5 hover:border-[#0057FF]/30 hover:bg-[#0057FF]/10 hover:text-white px-4 py-2 text-xs font-bold text-white transition-all active:scale-95 disabled:opacity-50 shadow-lg font-['Outfit']"
                                >
                                  {rollbackId === dep._id ? <RefreshCcw className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5 text-[#0057FF]" />}
                                  Rollback
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            ) : activeTab === "env" ? (
              <motion.div 
                key="env"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="rounded-none border border-white/[0.06] bg-[#09090b]/40 p-8 shadow-2xl backdrop-blur-xl hover:border-[#0057FF]/20 transition-all duration-300 space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-white font-['Outfit']">Environment Variables</h3>
                    <p className="text-xs text-zinc-500 mt-1 font-['Outfit'] tracking-wide">
                      Manage secret keys and variables available to your running service.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAdding(!isAdding)}
                    className="flex items-center gap-2 rounded-none bg-zinc-900 border border-white/10 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-[#0057FF]/30 hover:bg-[#0057FF]/10 hover:text-white transition-all active:scale-95 font-['Outfit']"
                  >
                    <Plus className="h-4 w-4 text-[#0057FF]" />
                    {isAdding ? "Cancel" : "Add Variable"}
                  </button>
                </div>

                <div className="overflow-hidden border border-white/[0.05] bg-zinc-950/20 rounded-none">
                  <table className="w-full text-left border-collapse font-sans">
                    <thead>
                      <tr className="border-b border-white/[0.06] bg-zinc-950/40 text-[9px] font-black uppercase tracking-[0.25em] text-zinc-500 font-['DM_Mono']">
                        <th className="px-6 py-4">Key</th>
                        <th className="px-6 py-4">Value</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03] text-sm">
                      {isAdding && (
                        <tr className="bg-[#0057FF]/5">
                          <td className="px-6 py-4">
                            <input
                              type="text"
                              placeholder="DATABASE_URL"
                              value={newKey}
                              onChange={(e) => setNewKey(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))}
                              className="w-full rounded-none border border-white/10 bg-zinc-950/80 px-3 py-2 text-xs font-mono text-white placeholder-zinc-750 focus:border-[#0057FF]/40 focus:outline-none"
                            />
                          </td>
                          <td className="px-6 py-4">
                            <input
                              type="text"
                              placeholder="mongodb://..."
                              value={newValue}
                              onChange={(e) => setNewValue(e.target.value)}
                              className="w-full rounded-none border border-white/10 bg-zinc-950/80 px-3 py-2 text-xs font-mono text-white placeholder-zinc-755 focus:border-[#0057FF]/40 focus:outline-none"
                            />
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              type="button"
                              onClick={handleAddEnv}
                              className="rounded-none bg-[#0057FF] px-4 py-2 text-[10px] font-black uppercase tracking-wider text-white hover:bg-[#0047DD] transition-all font-['Outfit']"
                            >
                              Add
                            </button>
                          </td>
                        </tr>
                      )}

                      {envVars.length === 0 && !isAdding ? (
                        <tr>
                          <td colSpan="3" className="px-6 py-10 text-center text-zinc-650 font-bold font-['Outfit']">
                            No environment variables configured.
                          </td>
                        </tr>
                      ) : (
                        envVars.map((ev, i) => (
                          <tr key={i} className="group hover:bg-[#0057FF]/5 transition-colors duration-150">
                            <td className="px-6 py-4 font-mono font-bold text-zinc-300">
                              {editingIndex === i ? (
                                <input
                                  type="text"
                                  value={editKey}
                                  onChange={(e) => setEditKey(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))}
                                  className="w-full rounded-none border border-white/10 bg-zinc-950/80 px-3 py-1.5 text-xs font-mono text-white focus:border-[#0057FF]/40 focus:outline-none"
                                />
                              ) : (
                                ev.key
                              )}
                            </td>
                            <td className="px-6 py-4 font-mono text-zinc-550">
                              {editingIndex === i ? (
                                <input
                                  type="text"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="w-full rounded-none border border-white/10 bg-zinc-950/80 px-3 py-1.5 text-xs font-mono text-white focus:border-[#0057FF]/40 focus:outline-none"
                                />
                              ) : (
                                "••••••••"
                              )}
                            </td>
                            <td className="px-6 py-4 text-right space-x-2">
                              {editingIndex === i ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveEditEnv(i)}
                                    className="rounded-none bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider hover:bg-emerald-500/20 transition-all font-['Outfit']"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingIndex(-1)}
                                    className="rounded-none bg-zinc-900 border border-white/5 text-zinc-400 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider hover:bg-zinc-800 transition-all font-['Outfit']"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditEnv(i)}
                                    className="inline-flex items-center justify-center p-2 rounded-none text-zinc-500 hover:text-white transition-colors border border-transparent hover:border-white/5"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteEnv(i)}
                                    className="inline-flex items-center justify-center p-2 rounded-none text-zinc-500 hover:text-red-450 transition-colors border border-transparent hover:border-red-500/10"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {envChanged && (
                  <div className="rounded-none border border-yellow-500/10 bg-yellow-500/5 p-4 text-xs text-yellow-500 flex items-center justify-between font-['Outfit']">
                    <span>⚠️ Changes will take effect on your next deployment. Click 'Redeploy' to apply.</span>
                  </div>
                )}

                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleSaveEnvVars}
                    disabled={savingEnv || !envChanged}
                    className="rounded-none bg-[#0057FF] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition-all hover:bg-[#0047DD] active:scale-95 disabled:opacity-50 disabled:pointer-events-none font-['Outfit']"
                  >
                    {savingEnv ? "Saving..." : "Save Variables"}
                  </button>
                </div>
              </motion.div>
            ) : activeTab === "settings" ? (
              <motion.div 
                key="settings"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="rounded-none border border-white/[0.06] bg-[#09090b]/40 p-8 shadow-2xl backdrop-blur-xl hover:border-[#0057FF]/20 transition-all duration-300 space-y-8 font-sans"
              >
                <div>
                  <h3 className="text-lg font-bold text-white font-['Outfit']">Service Configuration</h3>
                  <p className="text-xs text-zinc-500 mt-1 font-['Outfit'] tracking-wide">
                    Configure root directories, build workflows, and startup commands.
                  </p>
                </div>

                <form onSubmit={handleUpdateConfig} className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">
                        Root Directory
                      </label>
                      <input
                        type="text"
                        value={rootDir}
                        onChange={(e) => setRootDir(e.target.value)}
                        placeholder="/"
                        className="w-full rounded-none border bg-zinc-950/50 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-2 border-white/10 focus:border-[#0057FF]/50 focus:ring-[#0057FF]/10 font-mono"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">
                        Internal Port
                      </label>
                      <input
                        type="number"
                        value={internalPort}
                        onChange={(e) => setInternalPort(e.target.value)}
                        placeholder="3000"
                        className="w-full rounded-none border bg-zinc-950/50 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-2 border-white/10 focus:border-[#0057FF]/50 focus:ring-[#0057FF]/10 font-mono"
                      />
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">
                        Build Command
                      </label>
                      <input
                        type="text"
                        value={buildCommand}
                        onChange={(e) => setBuildCommand(e.target.value)}
                        placeholder="npm run build"
                        className="w-full rounded-none border bg-zinc-950/50 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-2 border-white/10 focus:border-[#0057FF]/50 focus:ring-[#0057FF]/10 font-mono"
                      />
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono']">
                        Start Command
                      </label>
                      <input
                        type="text"
                        value={startCommand}
                        onChange={(e) => setStartCommand(e.target.value)}
                        placeholder="npm start"
                        className="w-full rounded-none border bg-zinc-950/50 p-4 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none focus:ring-2 border-white/10 focus:border-[#0057FF]/50 focus:ring-[#0057FF]/10 font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <button
                      type="submit"
                      disabled={updatingConfig}
                      className="rounded-none bg-[#0057FF] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition-all hover:bg-[#0047DD] active:scale-95 disabled:opacity-50 disabled:pointer-events-none font-['Outfit']"
                    >
                      {updatingConfig ? "Updating..." : "Update Configurations"}
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              <motion.div 
                key="metrics"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans"
              >
                <div className="rounded-none border border-white/[0.06] bg-[#09090b]/40 p-8 shadow-2xl backdrop-blur-xl hover:border-[#0057FF]/20 transition-all duration-300 flex flex-col justify-between min-h-[200px]">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-['Outfit']">CPU Utilization</h4>
                    <span className="text-4xl font-black text-white mt-2 block font-['Outfit']">
                      {status === "live" ? `${cpu}%` : "0%"}
                    </span>
                  </div>
                  <div className="mt-6 space-y-2">
                    <div className="h-1.5 w-full bg-zinc-950 border border-white/5 rounded-none overflow-hidden">
                      <motion.div 
                        animate={{ width: status === "live" ? `${cpu}%` : "0%" }}
                        transition={{ duration: 0.5 }}
                        className="h-full bg-[#0057FF]"
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-bold text-zinc-650 font-mono">
                      <span>0%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-none border border-white/[0.06] bg-[#09090b]/40 p-8 shadow-2xl backdrop-blur-xl hover:border-[#0057FF]/20 transition-all duration-300 flex flex-col justify-between min-h-[200px]">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-['Outfit']">Memory Usage</h4>
                    <span className="text-4xl font-black text-white mt-2 block font-['Outfit']">
                      {status === "live" ? `${memory}MB` : "0MB"}
                      <span className="text-xs text-zinc-550 font-normal ml-2">/ 512MB capacity</span>
                    </span>
                  </div>
                  <div className="mt-6 space-y-2">
                    <div className="h-1.5 w-full bg-zinc-950 border border-white/5 rounded-none overflow-hidden">
                      <motion.div 
                        animate={{ width: status === "live" ? `${(memory / 512) * 100}%` : "0%" }}
                        transition={{ duration: 0.5 }}
                        className="h-full bg-emerald-500"
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-bold text-zinc-650 font-mono">
                      <span>0MB</span>
                      <span>512MB</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-none border border-white/[0.06] bg-[#09090b]/40 p-8 shadow-2xl backdrop-blur-xl hover:border-[#0057FF]/20 transition-all duration-300 flex flex-col justify-between min-h-[200px]">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-['Outfit']">Network I/O</h4>
                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between items-center text-sm border-b border-white/5 pb-2">
                        <span className="text-zinc-500 font-['Outfit']">Rx (Inbound)</span>
                        <span className="font-mono text-white font-bold">{status === "live" ? `${networkIn} KB/s` : "0 KB/s"}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-zinc-500 font-['Outfit']">Tx (Outbound)</span>
                        <span className="font-mono text-white font-bold">{status === "live" ? `${networkOut} KB/s` : "0 KB/s"}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-[10px] font-bold text-zinc-650 font-mono uppercase tracking-wider mt-4">
                    {status === "live" ? "🟢 Streaming live telemetry" : "⚪ Diagnostics inactive"}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => {
            setIsDeleteModalOpen(false);
            setDeleteConfirmName("");
          }}
          title="Delete Infrastructure"
        >
          <div className="space-y-6 font-sans">
            <div className="rounded-none bg-red-500/5 p-6 border border-red-500/10">
              <p className="text-zinc-400 leading-relaxed font-['Outfit']">
                You are about to permanently remove <span className="font-black text-white">{project?.name}</span> and all associated data. This action is irreversible.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-zinc-400 font-['Outfit'] leading-relaxed">
                Please type <span className="font-bold text-red-400 select-all font-mono">{project?.name}</span> to confirm:
              </p>
              <input
                type="text"
                value={deleteConfirmName}
                onChange={(e) => setDeleteConfirmName(e.target.value)}
                placeholder="Type project name here"
                className={`w-full rounded-none border p-4 text-sm text-white placeholder-zinc-700 transition-all focus:outline-none font-mono bg-zinc-950/50 ${
                  deleteConfirmName === (project?.name || "")
                    ? "border-green-500/30 focus:border-green-500/50"
                    : "border-white/10 focus:border-red-500/50 focus:ring-2 focus:ring-red-500/10"
                }`}
              />
            </div>

            <div className="flex gap-4 pt-2">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteConfirmName("");
                }}
                className="flex-1 rounded-none bg-zinc-900 py-4 text-sm font-bold text-white transition-all hover:bg-zinc-800 hover:border-white/20 active:scale-95 border border-white/5 font-['Outfit']"
              >
                Keep it
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting || deleteConfirmName !== (project?.name || "")}
                className="flex-1 rounded-none bg-red-600 py-4 text-sm font-bold text-white transition-all hover:bg-red-500 hover:shadow-[0_0_30px_rgba(220,38,38,0.3)] disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 font-['Outfit']"
              >
                {isDeleting ? "Deleting..." : "Confirm Removal"}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </PageTransition>
  );
}

