import React, { useState, useEffect } from "react";
import {
  BookOpen, ArrowRight, Key, Sliders, Terminal, Cpu,
  RefreshCcw, AlertTriangle, Info, CheckCircle, ChevronRight,
  Globe, Server, Layers, Code2, Shield, Zap, History, Trash2
} from "lucide-react";
import PageTransition from "../components/common/PageTransition";

const sections = [
  { id: "intro", label: "What is Shipyard?" },
  { id: "auth", label: "Authentication & Roles" },
  { id: "deploy", label: "Creating a Deployment" },
  { id: "types", label: "Service Types" },
  { id: "private", label: "Private Repositories" },
  { id: "env", label: "Environment Variables" },
  { id: "commands", label: "Build & Start Commands" },
  { id: "logs", label: "Logs & Telemetry" },
  { id: "controls", label: "Service Controls" },
  { id: "history", label: "Deployment History" },
  { id: "errors", label: "Common Errors & Fixes" },
];

function SectionHeading({ icon: Icon, number, title }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-6 h-6 rounded-none bg-[#0057FF]/10 border border-[#0057FF]/20 flex items-center justify-center text-[10px] font-bold text-[#0057FF] font-['DM_Mono'] flex-shrink-0">
        {number}
      </div>
      <h2 className="text-xl font-bold text-white flex items-center gap-2 font-['Outfit']">
        <Icon className="h-4 w-4 text-[#0057FF]" />
        {title}
      </h2>
    </div>
  );
}

function WarnBox({ title, children }) {
  return (
    <div className="border border-red-500/10 bg-red-500/5 p-5 space-y-2 text-xs font-['Outfit']">
      <div className="flex items-center gap-2 text-yellow-400 font-bold font-['DM_Mono'] text-[10px] uppercase tracking-widest">
        <AlertTriangle className="h-4 w-4" />
        {title}
      </div>
      <div className="text-zinc-400 leading-relaxed">{children}</div>
    </div>
  );
}

function InfoBox({ children }) {
  return (
    <div className="border border-[#0057FF]/10 bg-[#0057FF]/5 p-5 text-xs font-['Outfit'] text-zinc-400 leading-relaxed flex gap-3">
      <Info className="h-4 w-4 text-[#0057FF] flex-shrink-0 mt-0.5" />
      <div>{children}</div>
    </div>
  );
}

function TipBox({ children }) {
  return (
    <div className="border border-emerald-500/10 bg-emerald-500/5 p-5 text-xs font-['Outfit'] text-zinc-400 leading-relaxed flex gap-3">
      <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0 mt-0.5" />
      <div>{children}</div>
    </div>
  );
}

function CodeBlock({ children }) {
  return (
    <pre className="bg-[#09090b] border border-white/[0.06] p-4 text-[11px] font-['DM_Mono'] text-zinc-300 overflow-x-auto leading-relaxed">
      {children}
    </pre>
  );
}

function StepList({ steps }) {
  return (
    <div className="divide-y divide-white/[0.04]">
      {steps.map((step, i) => (
        <div key={i} className="flex gap-4 py-4">
          <div className="w-5 h-5 rounded-full border border-white/10 flex items-center justify-center text-[10px] font-bold text-zinc-500 font-['DM_Mono'] flex-shrink-0 mt-0.5">
            {i + 1}
          </div>
          <div>
            <p className="text-sm font-semibold text-white font-['Outfit'] mb-1">{step.label}</p>
            <p className="text-xs text-zinc-500 font-['Outfit'] leading-relaxed">{step.detail}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function KVTable({ rows }) {
  return (
    <table className="w-full text-xs border-collapse font-['Outfit'] mt-3">
      <thead>
        <tr className="border-b border-white/[0.06]">
          {Object.keys(rows[0]).map((k) => (
            <th key={k} className="text-left text-[9px] font-black uppercase tracking-widest text-zinc-600 pb-2 pr-6 font-['DM_Mono']">{k}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-white/[0.03] hover:bg-white/[0.01]">
            {Object.values(row).map((v, j) => (
              <td key={j} className="py-2.5 pr-6 text-zinc-400 align-top">{v}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Documentation() {
  const [activeSection, setActiveSection] = useState("intro");

  // Precise Scroll Spy
  useEffect(() => {
    const handleScroll = () => {
      const targetOffset = 180; // trigger offset from top of viewport
      
      const visibleSections = [];
      sections.forEach((section) => {
        const el = document.getElementById(section.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= targetOffset) {
            visibleSections.push({ id: section.id, top: rect.top });
          }
        }
      });
      
      if (visibleSections.length > 0) {
        setActiveSection(visibleSections[visibleSections.length - 1].id);
      } else {
        setActiveSection("intro");
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll(); // Initial call

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <PageTransition>
      <div className="flex gap-8 max-w-6xl mx-auto pb-16 font-sans">

        {/* Sticky Sidebar TOC */}
        <aside className="hidden xl:flex flex-col w-52 flex-shrink-0">
          <div className="sticky top-8 space-y-1">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-600 font-['DM_Mono'] mb-3">On this page</p>
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setActiveSection(s.id);
                  document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`flex items-center gap-2 w-full text-left px-2 py-1.5 text-xs font-['Outfit'] transition-colors ${
                  activeSection === s.id
                    ? "text-[#0057FF] border-l-2 border-[#0057FF] pl-1.5"
                    : "text-zinc-600 hover:text-zinc-300 border-l-2 border-transparent pl-1.5"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 min-w-0 space-y-14">

          {/* Hero */}
          <div className="border-b border-white/5 pb-6">
            <div className="flex items-center gap-3 text-[#0057FF] mb-3">
              <BookOpen className="h-5 w-5" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] font-['DM_Mono']">Full Reference</span>
            </div>
            <h1 className="text-4xl font-black tracking-tight text-white font-['Outfit']">
              Shipyard Documentation
            </h1>
            <p className="mt-2 text-sm text-zinc-500 font-['Outfit']">
              Complete guide to deploying, configuring, monitoring, and managing services on Shipyard.
            </p>
          </div>

          {/* Section 1 — What is Shipyard */}
          <section id="intro" className="space-y-4">
            <SectionHeading icon={Zap} number="01" title="What is Shipyard?" />
            <p className="text-sm text-zinc-400 font-['Outfit'] leading-relaxed">
              Shipyard is a self-hosted deployment platform — similar to Render or Railway — that lets you deploy web applications directly from a GitHub repository. Paste your repo URL, set build commands and environment variables, and Shipyard handles the rest: it clones the repo, generates a Dockerfile, builds a Docker image, runs the container, and exposes it on a public port.
            </p>
            <div className="grid grid-cols-3 gap-px bg-white/[0.04] mt-4">
              {[
                { label: "You provide", val: "GitHub URL, build command, start command, env vars, port" },
                { label: "Shipyard handles", val: "Git clone, Dockerfile generation, Docker build, container run, port mapping, log streaming" },
                { label: "Result", val: "Live container accessible at your server IP on an assigned port" },
              ].map((c) => (
                <div key={c.label} className="bg-[#09090b] p-4">
                  <p className="text-[9px] font-black uppercase tracking-widest text-zinc-600 font-['DM_Mono'] mb-1">{c.label}</p>
                  <p className="text-xs text-zinc-400 font-['Outfit'] leading-relaxed">{c.val}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 2 — Auth */}
          <section id="auth" className="space-y-4">
            <SectionHeading icon={Shield} number="02" title="Authentication & Roles" />
            <p className="text-sm text-zinc-400 font-['Outfit'] leading-relaxed">
              Shipyard uses OAuth — no passwords. Sign in with Google or GitHub. On first sign-in your account is created automatically. Sessions use short-lived JWT access tokens + httpOnly refresh token cookies, so you stay logged in securely across browser sessions.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Globe, title: "Google", desc: "Click Continue with Google on the login page. Works with any Gmail or Workspace account." },
                { icon: Code2, title: "GitHub", desc: "Click Continue with GitHub. Authorising with GitHub also enables private repo access for deployments." },
              ].map((p) => (
                <div key={p.title} className="border border-white/[0.06] bg-[#09090b]/40 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <p.icon className="h-4 w-4 text-[#0057FF]" />
                    <p className="text-sm font-bold text-white font-['Outfit']">{p.title}</p>
                  </div>
                  <p className="text-xs text-zinc-500 font-['Outfit'] leading-relaxed">{p.desc}</p>
                </div>
              ))}
            </div>
            <KVTable rows={[
              { Role: <code className="text-zinc-300 font-['DM_Mono'] text-[11px]">user</code>, "What they can do": "Create projects, deploy services, manage their own env vars and logs" },
              { Role: <code className="text-zinc-300 font-['DM_Mono'] text-[11px]">moderator</code>, "What they can do": "View all users and projects in the admin panel (read-only)" },
              { Role: <code className="text-zinc-300 font-['DM_Mono'] text-[11px]">admin</code>, "What they can do": "Everything — block/unblock users, change roles, delete any project" },
            ]} />
          </section>

          {/* Section 3 — Creating a deployment */}
          <section id="deploy" className="space-y-4">
            <SectionHeading icon={ArrowRight} number="03" title="Creating a Deployment" />
            <p className="text-sm text-zinc-400 font-['Outfit'] leading-relaxed">
              From the dashboard click <span className="text-white font-semibold">+ New Web Service</span> and follow these steps:
            </p>
            <StepList steps={[
              { label: "Choose service type", detail: "Select Static Site, Node.js Server, Next.js App, or Python App. This tells Shipyard how to auto-generate your Dockerfile. You can change it later." },
              { label: "Paste your GitHub repository URL", detail: "Example: https://github.com/yourusername/my-app. For private repos, add a Personal Access Token first — see Section 05." },
              { label: "Set root directory (if needed)", detail: "If your app is not in the repo root (e.g. it's inside frontend/ or server/), set this here. Leave blank if package.json is at the root." },
              { label: "Set build & start commands", detail: "For most Node.js apps: build = npm install, start = node index.js. See Section 07 for all framework examples." },
              { label: "Set port number", detail: "Enter the port your app listens on inside the container. Your app must bind to 0.0.0.0, not localhost. Example: 3000, 8000, 5000." },
              { label: "Add environment variables", detail: "Add secrets like MONGO_URI, JWT_SECRET, API_KEY. These are injected at runtime and never appear in logs." },
              { label: "Click Deploy", detail: "Shipyard clones your repo, generates a Dockerfile, builds the image, and starts the container. Watch live build logs in the logs panel as it runs." },
            ]} />
            <TipBox>
              Once deployment finishes your service gets a <span className="text-emerald-400 font-semibold">live</span> status and an assigned port. Access it at <code className="text-zinc-300 font-['DM_Mono'] text-[11px]">http://your-server-ip:assigned-port</code>.
            </TipBox>
          </section>

          {/* Section 4 — Service types */}
          <section id="types" className="space-y-4">
            <SectionHeading icon={Layers} number="04" title="Service Types" />
            <p className="text-sm text-zinc-400 font-['Outfit'] leading-relaxed">
              Shipyard auto-generates the right Dockerfile for each type. Select the one that matches your project.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Globe, title: "Static Site", desc: "Builds your frontend to static files and serves them. Best for React, Vue, Vite, or plain HTML.", note: "Build: npm run build → Serve: /dist folder" },
                { icon: Server, title: "Node.js Server", desc: "Runs a persistent Node.js process. For Express, Fastify, NestJS, or any custom JS/TS backend.", note: "Start: node index.js or npm start" },
                { icon: Layers, title: "Next.js App", desc: "Full-stack Next.js with SSR, API routes, and edge config. Runs next start after building.", note: "Build: npm run build → Start: npm start" },
                { icon: Code2, title: "Python App", desc: "Runs a Python process. Supports Flask, FastAPI, Django, or any custom script.", note: "Start: python app.py or uvicorn main:app" },
              ].map((s) => (
                <div key={s.title} className="border border-white/[0.06] bg-[#09090b]/40 p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <s.icon className="h-4 w-4 text-[#0057FF]" />
                    <p className="text-sm font-bold text-white font-['Outfit']">{s.title}</p>
                  </div>
                  <p className="text-xs text-zinc-500 font-['Outfit'] leading-relaxed">{s.desc}</p>
                  <p className="text-[10px] text-zinc-600 font-['DM_Mono']">{s.note}</p>
                </div>
              ))}
            </div>
            <InfoBox>
              For Next.js apps, <code className="text-zinc-300 font-['DM_Mono'] text-[11px]">NEXT_PUBLIC_*</code> variables must be added before deploying — Next.js bakes them into the build at compile time. Other runtime vars like database URLs can be added anytime and take effect on the next redeploy.
            </InfoBox>
          </section>

          {/* Section 5 — Private repos */}
          <section id="private" className="space-y-4">
            <SectionHeading icon={Key} number="05" title="Private Repositories" />
            <p className="text-sm text-zinc-400 font-['Outfit'] leading-relaxed">
              For private GitHub repos, Shipyard needs a Personal Access Token (PAT) to clone your code. This token is stored securely and never shown in logs.
            </p>
            <StepList steps={[
              { label: "Go to GitHub → Settings → Developer Settings", detail: "Navigate to Personal Access Tokens → Tokens (Classic)." },
              { label: "Click Generate new token (Classic)", detail: 'Give it a name like shipyard-deploy. Under scopes, check the repo checkbox to grant read access to private repos.' },
              { label: "Copy the token immediately", detail: "It starts with ghp_... Copy it now — GitHub won't show it again after you leave the page." },
              { label: "Save it in Shipyard Settings", detail: "Go to Settings → Integrations in your Shipyard dashboard. Paste the token and save. It's used automatically for all future private repo deployments." },
            ]} />
            <WarnBox title="Token expiry warning">
              If your PAT expires, deployments of private repos will fail with a "clone failed" error. Go back to GitHub, generate a new token, and update it in Settings → Integrations.
            </WarnBox>
          </section>

          {/* Section 6 — Env vars */}
          <section id="env" className="space-y-4">
            <SectionHeading icon={Sliders} number="06" title="Environment Variables" />
            <p className="text-sm text-zinc-400 font-['Outfit'] leading-relaxed">
              Environment variables let you pass secrets and config to your app without hardcoding them in source code. They are injected into the container at runtime.
            </p>
            <KVTable rows={[
              { Variable: <code className="text-cyan-400 font-['DM_Mono'] text-[11px]">MONGO_URI</code>, "Example value": <code className="text-zinc-400 font-['DM_Mono'] text-[11px]">mongodb://host.docker.internal:27017/mydb</code>, Notes: "See warning below for local databases" },
              { Variable: <code className="text-cyan-400 font-['DM_Mono'] text-[11px]">JWT_SECRET</code>, "Example value": <code className="text-zinc-400 font-['DM_Mono'] text-[11px]">a-long-random-string</code>, Notes: "Min 32 characters, keep private" },
              { Variable: <code className="text-cyan-400 font-['DM_Mono'] text-[11px]">PORT</code>, "Example value": <code className="text-zinc-400 font-['DM_Mono'] text-[11px]">3000</code>, Notes: "Should match port set in deployment config" },
              { Variable: <code className="text-cyan-400 font-['DM_Mono'] text-[11px]">NODE_ENV</code>, "Example value": <code className="text-zinc-400 font-['DM_Mono'] text-[11px]">production</code>, Notes: "Enables production optimisations in most frameworks" },
              { Variable: <code className="text-cyan-400 font-['DM_Mono'] text-[11px]">API_KEY</code>, "Example value": <code className="text-zinc-400 font-['DM_Mono'] text-[11px]">sk-...</code>, Notes: "Any third-party API secret" },
            ]} />
            <WarnBox title="Localhost won't work inside containers">
              Your app runs inside a Docker container. If your database is on your host machine, using <code className="text-red-400 font-['DM_Mono'] text-[11px]">127.0.0.1</code> or <code className="text-red-400 font-['DM_Mono'] text-[11px]">localhost</code> in the connection URL will fail — the container can't reach the host that way.
              <br /><br />
              Use these instead:
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="p-3 bg-zinc-950/60 border border-white/[0.05]">
                  <span className="text-[9px] font-black uppercase tracking-widest text-zinc-600 block font-['DM_Mono'] mb-1">Windows / macOS</span>
                  <code className="text-cyan-400 font-['DM_Mono'] text-[11px]">mongodb://host.docker.internal:27017/db</code>
                </div>
                <div className="p-3 bg-zinc-950/60 border border-white/[0.05]">
                  <span className="text-[9px] font-black uppercase tracking-widest text-zinc-600 block font-['DM_Mono'] mb-1">Linux</span>
                  <code className="text-cyan-400 font-['DM_Mono'] text-[11px]">mongodb://172.17.0.1:27017/db</code>
                </div>
              </div>
              <br />
              If your database is hosted externally (MongoDB Atlas, Neon, PlanetScale etc.) this doesn't apply — just use the connection string they provide.
            </WarnBox>
            <TipBox>
              Update env vars anytime from your service page. Changes take effect on the next deploy — click <span className="text-white font-semibold">Redeploy</span> after saving to apply immediately.
            </TipBox>
          </section>

          {/* Section 7 — Commands */}
          <section id="commands" className="space-y-4">
            <SectionHeading icon={Code2} number="07" title="Build & Start Commands" />
            <p className="text-sm text-zinc-400 font-['Outfit'] leading-relaxed">
              Shipyard runs a <span className="text-white font-semibold">build command</span> once to install deps and compile, then a <span className="text-white font-semibold">start command</span> to run your app.
            </p>
            {[
              { lang: "Node.js / Express", build: "npm install", start: "node index.js   # or: node server.js, node src/app.js" },
              { lang: "Next.js", build: "npm install && npm run build", start: "npm start   # runs: next start" },
              { lang: "React / Vite (static)", build: "npm install && npm run build", start: "# Leave blank — Shipyard serves the /dist folder automatically" },
              { lang: "Python / FastAPI", build: "pip install -r requirements.txt", start: "uvicorn main:app --host 0.0.0.0 --port 8000" },
            ].map((c) => (
              <div key={c.lang}>
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600 font-['DM_Mono'] mb-1">{c.lang}</p>
                <CodeBlock>{`# Build command\n${c.build}\n\n# Start command\n${c.start}`}</CodeBlock>
              </div>
            ))}
            <WarnBox title="Always bind to 0.0.0.0">
              Your app must listen on <code className="text-red-400 font-['DM_Mono'] text-[11px]">0.0.0.0</code>, not <code className="text-red-400 font-['DM_Mono'] text-[11px]">localhost</code> or <code className="text-red-400 font-['DM_Mono'] text-[11px]">127.0.0.1</code>. Binding to localhost inside a container means Shipyard can't route traffic to your app.
              <br /><br />
              Express: <code className="text-zinc-300 font-['DM_Mono'] text-[11px]">app.listen(PORT, '0.0.0.0')</code><br />
              FastAPI: <code className="text-zinc-300 font-['DM_Mono'] text-[11px]">uvicorn main:app --host 0.0.0.0</code>
            </WarnBox>
          </section>

          {/* Section 8 — Logs */}
          <section id="logs" className="space-y-4">
            <SectionHeading icon={Terminal} number="08" title="Logs & Telemetry" />
            <p className="text-sm text-zinc-400 font-['Outfit'] leading-relaxed">
              Shipyard streams real-time logs from your container using SSE (Server-Sent Events). No refresh needed — logs appear the moment they're emitted.
            </p>
            <div className="border border-white/[0.06] bg-[#09090b] divide-y divide-white/[0.04] font-['DM_Mono'] text-[11px]">
              {[
                { tag: "APP", tagColor: "text-[#0057FF] bg-[#0057FF]/10", time: "12:04:03", msg: "Server listening on port 3000" },
                { tag: "APP", tagColor: "text-[#0057FF] bg-[#0057FF]/10", time: "12:04:05", msg: "MongoDB connected successfully" },
                { tag: "ERR", tagColor: "text-red-400 bg-red-500/10", time: "12:04:07", msg: "ECONNREFUSED 127.0.0.1:27017 — use host.docker.internal instead" },
                { tag: "SYS", tagColor: "text-emerald-400 bg-emerald-500/10", time: "12:04:09", msg: "CPU: 3.2% | RAM: 48 MB / 512 MB | NET ↑ 1.2 KB/s ↓ 0.4 KB/s" },
              ].map((l, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-2.5">
                  <span className={`text-[9px] font-black px-1.5 py-0.5 flex-shrink-0 ${l.tagColor}`}>{l.tag}</span>
                  <span className="text-zinc-600 flex-shrink-0 w-14">{l.time}</span>
                  <span className="text-zinc-400">{l.msg}</span>
                </div>
              ))}
            </div>
            <KVTable rows={[
              { Tag: <span className="text-[#0057FF] font-['DM_Mono'] text-[11px]">[APP]</span>, "What it means": "Standard output from your app — console.log, print(), info messages" },
              { Tag: <span className="text-red-400 font-['DM_Mono'] text-[11px]">[ERR]</span>, "What it means": "Error output (stderr) — crashes, unhandled exceptions, connection failures" },
              { Tag: <span className="text-emerald-400 font-['DM_Mono'] text-[11px]">[SYS]</span>, "What it means": "Container system metrics — CPU %, RAM usage in MB, network in/out KB/s" },
            ]} />
            <TipBox>
              If your app crashes and logs show nothing, check for a missing <code className="text-zinc-300 font-['DM_Mono'] text-[11px]">start</code> script in package.json, or a port binding error. SYS logs showing CPU at 100% usually means a crash loop.
            </TipBox>
          </section>

          {/* Section 9 — Controls */}
          <section id="controls" className="space-y-4">
            <SectionHeading icon={RefreshCcw} number="09" title="Service Controls" />
            <p className="text-sm text-zinc-400 font-['Outfit'] leading-relaxed">
              Control your deployment lifecycle from the service detail page:
            </p>
            <div className="divide-y divide-white/[0.04]">
              {[
                { badge: "Redeploy", color: "text-[#0057FF] bg-[#0057FF]/10", title: "Pull latest code and rebuild", desc: "Shipyard pulls the latest commits from your repo, clears the old build, reinstalls dependencies, rebuilds the Docker image, and starts a new container. Your old container keeps running until the new one is ready — zero downtime." },
                { badge: "Suspend", color: "text-yellow-400 bg-yellow-500/10", title: "Stop the running container", desc: "Immediately stops your container. Config, env vars, and logs are preserved. Use this to save resources when you don't need the service running. Resume anytime with Redeploy." },
                { badge: "Rollback", color: "text-emerald-400 bg-emerald-500/10", title: "Restore a previous working version", desc: "Shipyard keeps past Docker images cached. If a new deploy breaks your app, click Rollback next to any past deployment to instantly switch back — no rebuild needed, takes seconds." },
                { badge: "Delete", color: "text-red-400 bg-red-500/10", title: "Permanently remove the service", desc: "Stops the container, removes the Docker image, frees the assigned port, and deletes all deployment records. This cannot be undone." },
              ].map((c) => (
                <div key={c.badge} className="flex gap-4 py-4">
                  <span className={`text-[9px] font-black px-2 py-1 flex-shrink-0 font-['DM_Mono'] uppercase tracking-widest h-fit mt-0.5 ${c.color}`}>{c.badge}</span>
                  <div>
                    <p className="text-sm font-semibold text-white font-['Outfit'] mb-1">{c.title}</p>
                    <p className="text-xs text-zinc-500 font-['Outfit'] leading-relaxed">{c.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 10 — History */}
          <section id="history" className="space-y-4">
            <SectionHeading icon={History} number="10" title="Deployment History" />
            <p className="text-sm text-zinc-400 font-['Outfit'] leading-relaxed">
              Every deploy is saved with its status and timestamp. View it in the History tab on your service page.
            </p>
            <KVTable rows={[
              { Status: <span className="text-emerald-400 font-['DM_Mono'] text-[11px]">● live</span>, Meaning: "Container is running and serving traffic" },
              { Status: <span className="text-[#0057FF] font-['DM_Mono'] text-[11px]">● building</span>, Meaning: "Currently cloning repo and building Docker image" },
              { Status: <span className="text-yellow-400 font-['DM_Mono'] text-[11px]">● queued</span>, Meaning: "Waiting for a build worker to become available" },
              { Status: <span className="text-red-400 font-['DM_Mono'] text-[11px]">● failed</span>, Meaning: "Build or start failed — check logs for the exact error" },
              { Status: <span className="text-zinc-500 font-['DM_Mono'] text-[11px]">● stopped</span>, Meaning: "Manually suspended or replaced by a newer deployment" },
            ]} />
            <InfoBox>
              To rollback: open your service page → <span className="text-white font-semibold">History tab</span> → click <span className="text-white font-semibold">Rollback</span> next to any past deploy. Shipyard loads that cached image into a new container instantly.
            </InfoBox>
          </section>

          {/* Section 11 — Errors */}
          <section id="errors" className="space-y-4">
            <SectionHeading icon={AlertTriangle} number="11" title="Common Errors & Fixes" />
            <KVTable rows={[
              { Error: <code className="text-red-400 font-['DM_Mono'] text-[11px]">ECONNREFUSED 127.0.0.1</code>, Cause: "Database URL pointing to localhost inside container", Fix: "Use host.docker.internal (Mac/Win) or 172.17.0.1 (Linux)" },
              { Error: <code className="text-red-400 font-['DM_Mono'] text-[11px]">Clone failed / 401</code>, Cause: "Private repo with no PAT or expired token", Fix: "Add/renew Personal Access Token in Settings → Integrations" },
              { Error: <code className="text-red-400 font-['DM_Mono'] text-[11px]">Port already in use</code>, Cause: "Port conflict between services", Fix: "Read PORT from process.env.PORT — don't hardcode it" },
              { Error: <code className="text-red-400 font-['DM_Mono'] text-[11px]">App not reachable after deploy</code>, Cause: "App binding to localhost instead of 0.0.0.0", Fix: "Change server to listen on 0.0.0.0 explicitly" },
              { Error: <code className="text-red-400 font-['DM_Mono'] text-[11px]">Next.js build fails — env undefined</code>, Cause: "NEXT_PUBLIC_* vars missing at build time", Fix: "Add them before deploying, then redeploy" },
              { Error: <code className="text-red-400 font-['DM_Mono'] text-[11px]">Container crash loop (CPU 100%)</code>, Cause: "App exits immediately on start", Fix: "Check ERR logs — usually missing env var or bad DB connection" },
              { Error: <code className="text-red-400 font-['DM_Mono'] text-[11px]">npm install fails</code>, Cause: "Wrong Node version or package.json not at root", Fix: "Set root directory correctly, or add .nvmrc to pin Node version" },
            ]} />
          </section>

        </div>
      </div>
    </PageTransition>
  );
}
