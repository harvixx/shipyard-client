import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen, ArrowRight, Key, Sliders, Terminal, Cpu,
  RefreshCcw, AlertTriangle, Info, CheckCircle, ChevronRight,
  Globe, Server, Layers, Code2, Shield, Zap, History
} from "lucide-react";
import PageTransition from "../components/common/PageTransition";
import logoImg from "../assets/logo_processed.png";
import "./Landing.css";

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
    <div className="flex items-center gap-3 mb-6">
      <div className="w-6 h-6 rounded-none bg-[#0057FF]/10 border border-[#0057FF]/20 flex items-center justify-center text-[10px] font-bold text-[#0057FF] font-['DM_Mono'] flex-shrink-0">
        {number}
      </div>
      <h2 className="text-xl font-bold text-[#0a0a0a] flex items-center gap-2 font-['Outfit']">
        <Icon className="h-4 w-4 text-[#0057FF]" />
        {title}
      </h2>
    </div>
  );
}

function WarnBox({ title, children }) {
  return (
    <div className="border border-red-200 bg-red-50/40 p-5 space-y-2 text-xs font-['Outfit']">
      <div className="flex items-center gap-2 text-red-700 font-bold font-['DM_Mono'] text-[10px] uppercase tracking-widest">
        <AlertTriangle className="h-4 w-4 text-red-600" />
        {title}
      </div>
      <div className="text-zinc-750 leading-relaxed">{children}</div>
    </div>
  );
}

function InfoBox({ children }) {
  return (
    <div className="border border-blue-200 bg-blue-50/40 p-5 text-xs font-['Outfit'] text-zinc-750 leading-relaxed flex gap-3">
      <Info className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
      <div>{children}</div>
    </div>
  );
}

function TipBox({ children }) {
  return (
    <div className="border border-emerald-200 bg-emerald-50/40 p-5 text-xs font-['Outfit'] text-zinc-750 leading-relaxed flex gap-3">
      <CheckCircle className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" />
      <div>{children}</div>
    </div>
  );
}

function CodeBlock({ children }) {
  return (
    <pre className="bg-[#09090b] border border-zinc-800 p-4 text-[11px] font-['DM_Mono'] text-zinc-300 overflow-x-auto leading-relaxed">
      {children}
    </pre>
  );
}

function StepList({ steps }) {
  return (
    <div className="divide-y divide-zinc-200/60">
      {steps.map((step, i) => (
        <div key={i} className="flex gap-4 py-4">
          <div className="w-5 h-5 rounded-full border border-zinc-300 flex items-center justify-center text-[10px] font-bold text-zinc-500 font-['DM_Mono'] flex-shrink-0 mt-0.5">
            {i + 1}
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900 font-['Outfit'] mb-1">{step.label}</p>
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
        <tr className="border-b border-zinc-200">
          {Object.keys(rows[0]).map((k) => (
            <th key={k} className="text-left text-[9px] font-black uppercase tracking-widest text-zinc-500 pb-2 pr-6 font-['DM_Mono']">{k}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-zinc-100 hover:bg-zinc-50/50">
            {Object.values(row).map((v, j) => (
              <td key={j} className="py-2.5 pr-6 text-zinc-600 align-top">{v}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function PublicDocs() {
  const [activeSection, setActiveSection] = useState("intro");
  const [darkNav, setDarkNav] = useState(false);

  // Navbar Scroll Handler
  useEffect(() => {
    const handleScroll = () => {
      setDarkNav(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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

  // Custom Cursor & Magnetic Physics Logic
  useEffect(() => {
    const dot = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    if (!dot || !ring) return;

    let mx = -200, my = -200;
    let rx = -200, ry = -200;
    let dx = -200, dy = -200;
    let rafId;
    let isVisible = false;

    const darkSections = [
      '.section-product',
      '.section-marquee',
      '.section-test',
      '.section-cta',
      'footer',
      'nav.dark-nav'
    ];

    const handleMouseMove = (e) => {
      mx = e.clientX; my = e.clientY;
      if (!isVisible) {
        dx = mx; dy = my; rx = mx; ry = my;
        dot.style.left = dx + 'px';
        dot.style.top = dy + 'px';
        ring.style.left = rx + 'px';
        ring.style.top = ry + 'px';
        isVisible = true;
        dot.style.opacity = '1';
        ring.style.opacity = '1';
      }
      checkDarkSection(e);
      if (!rafId) rafId = requestAnimationFrame(animateCursor);
    };

    const handleMouseLeave = () => {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
      isVisible = false;
    };

    const handleMouseEnter = () => {
      dot.style.opacity = '1';
      ring.style.opacity = '1';
      isVisible = true;
    };

    const lerp = (a, b, t) => a + (b - a) * t;

    const animateCursor = () => {
      dx = lerp(dx, mx, 0.55);
      dy = lerp(dy, my, 0.55);
      dot.style.left = dx + 'px';
      dot.style.top = dy + 'px';

      rx = lerp(rx, mx, 0.12);
      ry = lerp(ry, my, 0.12);
      ring.style.left = rx + 'px';
      ring.style.top = ry + 'px';

      const vx = mx - rx;
      const vy = my - ry;
      const speed = Math.sqrt(vx * vx + vy * vy);
      const squish = Math.min(speed * 0.018, 0.35);
      const angle = Math.atan2(vy, vx) * (180 / Math.PI);
      const scaleX = 1 + squish;
      const scaleY = 1 - squish * 0.5;
      ring.style.transform = `translate(-50%,-50%) rotate(${angle}deg) scale(${scaleX},${scaleY})`;

      rafId = requestAnimationFrame(animateCursor);
    };

    const checkDarkSection = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el) return;
      let isDark = false;
      for (const sel of darkSections) {
        if (el.closest(sel)) { isDark = true; break; }
      }
      if (isDark) document.body.classList.add('cursor-dark');
      else document.body.classList.remove('cursor-dark');
    };

    const handleHoverEnter = () => document.body.classList.add('cursor-hover');
    const handleHoverLeave = () => document.body.classList.remove('cursor-hover');
    const handleTextEnter = () => {
      if (!document.body.classList.contains('cursor-hover')) {
        document.body.classList.add('cursor-text');
      }
    };
    const handleTextLeave = () => document.body.classList.remove('cursor-text');

    const attachHoverStates = () => {
      document.querySelectorAll('button, a, .feat-card, .tab, .test-btn, .faq-btn, .step').forEach(el => {
        el.addEventListener('mouseenter', handleHoverEnter);
        el.addEventListener('mouseleave', handleHoverLeave);
      });
      document.querySelectorAll('p, h1, h2, h3, h4, .hero-sub, .about-body, .feat-desc, .step-desc, .test-quote, .faq-answer').forEach(el => {
        el.addEventListener('mouseenter', handleTextEnter);
        el.addEventListener('mouseleave', handleTextLeave);
      });
    };

    const handleMagneticMove = function (e) {
      const rect = this.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const mdx = (e.clientX - cx) * 0.38;
      const mdy = (e.clientY - cy) * 0.38;
      this.style.transform = `translate(${mdx}px, ${mdy}px)`;
      document.body.classList.add('cursor-magnetic');
      document.body.classList.remove('cursor-hover');
    };
    const handleMagneticLeave = function () {
      this.style.transform = 'translate(0px, 0px)';
      document.body.classList.remove('cursor-magnetic');
    };

    const attachMagnetic = () => {
      document.querySelectorAll('.magnetic').forEach(el => {
        el.addEventListener('mousemove', handleMagneticMove);
        el.addEventListener('mouseleave', handleMagneticLeave);
      });
    };

    const handleClickBurst = (e) => {
      for (let i = 0; i < 8; i++) {
        const p = document.createElement('div');
        const angle = (i / 8) * Math.PI * 2;
        const dist = 28 + Math.random() * 20;
        p.style.cssText = `
          position:fixed; left:${e.clientX}px; top:${e.clientY}px;
          width:4px; height:4px; background:#0057FF; border-radius:50%;
          pointer-events:none; z-index:99997; transform:translate(-50%,-50%);
          transition:transform 0.5s cubic-bezier(0.25,0.46,0.45,0.94),opacity 0.5s ease;
          opacity:1;
        `;
        document.body.appendChild(p);
        requestAnimationFrame(() => {
          p.style.transform = `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px))`;
          p.style.opacity = '0';
        });
        setTimeout(() => p.remove(), 520);
      }
    };

    // Attach global events
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);
    document.addEventListener('click', handleClickBurst);

    const timeout = setTimeout(() => {
      attachHoverStates();
      attachMagnetic();
    }, 100);

    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(rafId);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      document.removeEventListener('click', handleClickBurst);
      document.body.classList.remove('cursor-dark', 'cursor-hover', 'cursor-text', 'cursor-magnetic');
    };
  }, []);

  return (
    <PageTransition>
      <div className="landing-page min-h-screen bg-[#ffffff]">
        <div id="cursor-dot"></div>
        <div id="cursor-ring"></div>
        
        {/* Navigation Bar */}
        <nav id="navbar" className={darkNav ? 'dark-nav' : ''}>
          <Link className="nav-logo" to="/">
            <img src={logoImg} alt="Shipyard" className="nav-logo-img" />
          </Link>
          <ul className="nav-links">
            <li><Link to="/">Home</Link></li>
            <li><a href="/#features">Features</a></li>
            <li><a href="/#about">About</a></li>
            <li><a href="/#how">How It Works</a></li>
            <li><Link to="/documentation" className="text-[#0057FF] font-bold">Docs</Link></li>
          </ul>
          <div className="nav-ctas">
            <Link to="/login" className="btn-ghost magnetic">Sign In</Link>
            <Link to="/dashboard" className="btn-primary magnetic">Deploy Now →</Link>
          </div>
        </nav>

        {/* Hero Banner Area */}
        <div className="pt-28 pb-10 bg-zinc-50 border-b border-zinc-200/60 px-6 lg:px-12">
          <div className="max-w-6xl mx-auto flex flex-col gap-2">
            <div className="flex items-center gap-2.5 text-[#0057FF] font-black uppercase tracking-[0.2em] font-['DM_Mono'] text-[10px]">
              <BookOpen className="h-4.5 w-4.5" />
              <span>Developer Reference Documentation</span>
            </div>
            <h1 className="text-3xl lg:text-4xl font-black text-zinc-950 font-['Outfit'] uppercase tracking-tight">
              Shipyard Platform Manual
            </h1>
            <p className="text-xs text-zinc-500 font-['Outfit'] tracking-wide">
              Complete engineering blueprints for deploying, configuring, and monitoring web services.
            </p>
          </div>
        </div>

        {/* Content Wrapper */}
        <div className="max-w-6xl mx-auto px-6 lg:px-12 py-16 flex gap-10">
          
          {/* Sticky Left Sidebar */}
          <aside className="hidden xl:flex flex-col w-56 flex-shrink-0">
            <div className="sticky top-24 space-y-1">
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 font-['DM_Mono'] mb-3">On this page</p>
              {sections.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setActiveSection(s.id);
                    document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`flex items-center gap-2 w-full text-left px-2 py-2 text-xs font-['Outfit'] transition-all duration-200 uppercase tracking-wider ${
                    activeSection === s.id
                      ? "text-[#0057FF] border-l-2 border-[#0057FF] pl-2 font-bold"
                      : "text-zinc-500 hover:text-zinc-950 border-l-2 border-transparent pl-2"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </aside>

          {/* Core Text Section */}
          <div className="flex-1 min-w-0 space-y-16">
            
            {/* Section 1 — What is Shipyard */}
            <section id="intro" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={Zap} number="01" title="What is Shipyard?" />
              <p className="text-sm text-zinc-650 leading-relaxed font-sans">
                Shipyard is a self-hosted deployment platform — similar to Render or Railway — that lets you deploy web applications directly from a GitHub repository. Paste your repo URL, set build commands and environment variables, and Shipyard handles the rest: it clones the repo, generates a Dockerfile, builds a Docker image, runs the container, and exposes it on a public port.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-zinc-200 border border-zinc-250/60 mt-4">
                {[
                  { label: "You provide", val: "GitHub URL, build command, start command, env vars, port" },
                  { label: "Shipyard handles", val: "Git clone, Dockerfile generation, Docker build, container run, port mapping, log streaming" },
                  { label: "Result", val: "Live container accessible at your server IP on an assigned port" },
                ].map((c) => (
                  <div key={c.label} className="bg-zinc-50 p-5">
                    <p className="text-[9px] font-black uppercase tracking-widest text-[#0057FF] font-['DM_Mono'] mb-1.5">{c.label}</p>
                    <p className="text-xs text-zinc-600 font-['Outfit'] leading-relaxed">{c.val}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 2 — Auth */}
            <section id="auth" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={Shield} number="02" title="Authentication & Roles" />
              <p className="text-sm text-zinc-650 leading-relaxed font-sans">
                Shipyard uses OAuth — no passwords. Sign in with Google or GitHub. On first sign-in your account is created automatically. Sessions use short-lived JWT access tokens + httpOnly refresh token cookies, so you stay logged in securely across browser sessions.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { icon: Globe, title: "Google Login", desc: "Click Continue with Google on the login page. Works with any Gmail or Workspace account." },
                  { icon: Code2, title: "GitHub Link", desc: "Click Continue with GitHub. Authorising with GitHub also enables private repo access for deployments." },
                ].map((p) => (
                  <div key={p.title} className="border border-zinc-200 bg-zinc-50 p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <p.icon className="h-4 w-4 text-[#0057FF]" />
                      <p className="text-sm font-bold text-zinc-900 font-['Outfit']">{p.title}</p>
                    </div>
                    <p className="text-xs text-zinc-500 font-['Outfit'] leading-relaxed">{p.desc}</p>
                  </div>
                ))}
              </div>
              <KVTable rows={[
                { Role: <code className="text-[#0057FF] font-['DM_Mono'] text-[11px]">user</code>, "What they can do": "Create projects, deploy services, manage their own env vars and logs" },
                { Role: <code className="text-[#0057FF] font-['DM_Mono'] text-[11px]">moderator</code>, "What they can do": "View all users and projects in the admin panel (read-only)" },
                { Role: <code className="text-[#0057FF] font-['DM_Mono'] text-[11px]">admin</code>, "What they can do": "Everything — block/unblock users, change roles, delete any project" },
              ]} />
            </section>

            {/* Section 3 — Creating a deployment */}
            <section id="deploy" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={ArrowRight} number="03" title="Creating a Deployment" />
              <p className="text-sm text-zinc-650 leading-relaxed font-sans">
                From the dashboard click <span className="text-zinc-950 font-bold">+ New Web Service</span> and follow these steps:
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
                Once deployment finishes your service gets a <span className="text-emerald-700 font-bold">live</span> status and an assigned port. Access it at <code className="text-zinc-900 font-['DM_Mono'] text-[11px]">http://your-server-ip:assigned-port</code>.
              </TipBox>
            </section>

            {/* Section 4 — Service types */}
            <section id="types" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={Layers} number="04" title="Service Types" />
              <p className="text-sm text-zinc-650 leading-relaxed font-sans">
                Shipyard auto-generates the right Dockerfile for each type. Select the one that matches your project.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { icon: Globe, title: "Static Site", desc: "Builds your frontend to static files and serves them. Best for React, Vue, Vite, or plain HTML.", note: "Build: npm run build → Serve: /dist folder" },
                  { icon: Server, title: "Node.js Server", desc: "Runs a persistent Node.js process. For Express, Fastify, NestJS, or any custom JS/TS backend.", note: "Start: node index.js or npm start" },
                  { icon: Layers, title: "Next.js App", desc: "Full-stack Next.js with SSR, API routes, and edge config. Runs next start after building.", note: "Build: npm run build → Start: npm start" },
                  { icon: Code2, title: "Python App", desc: "Runs a Python process. Supports Flask, FastAPI, Django, or any custom script.", note: "Start: python app.py or uvicorn main:app" },
                ].map((s) => (
                  <div key={s.title} className="border border-zinc-200 bg-zinc-50 p-5 space-y-2">
                    <div className="flex items-center gap-2">
                      <s.icon className="h-4 w-4 text-[#0057FF]" />
                      <p className="text-sm font-bold text-zinc-900 font-['Outfit']">{s.title}</p>
                    </div>
                    <p className="text-xs text-zinc-500 font-['Outfit'] leading-relaxed">{s.desc}</p>
                    <p className="text-[10px] text-zinc-400 font-['DM_Mono']">{s.note}</p>
                  </div>
                ))}
              </div>
              <InfoBox>
                For Next.js apps, <code className="text-zinc-900 font-['DM_Mono'] text-[11px]">NEXT_PUBLIC_*</code> variables must be added before deploying — Next.js bakes them into the build at compile time. Other runtime vars like database URLs can be added anytime and take effect on the next redeploy.
              </InfoBox>
            </section>

            {/* Section 5 — Private repos */}
            <section id="private" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={Key} number="05" title="Private Repositories" />
              <p className="text-sm text-zinc-650 leading-relaxed font-sans">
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
            <section id="env" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={Sliders} number="06" title="Environment Variables" />
              <p className="text-sm text-zinc-650 leading-relaxed font-sans">
                Environment variables let you pass secrets and config to your app without hardcoding them in source code. They are injected into the container at runtime.
              </p>
              <KVTable rows={[
                { Variable: <code className="text-[#0057FF] font-['DM_Mono'] text-[11px]">MONGO_URI</code>, "Example value": <code className="text-zinc-600 font-['DM_Mono'] text-[11px]">mongodb://host.docker.internal:27017/mydb</code>, Notes: "See warning below for local databases" },
                { Variable: <code className="text-[#0057FF] font-['DM_Mono'] text-[11px]">JWT_SECRET</code>, "Example value": <code className="text-zinc-600 font-['DM_Mono'] text-[11px]">a-long-random-string</code>, Notes: "Min 32 characters, keep private" },
                { Variable: <code className="text-[#0057FF] font-['DM_Mono'] text-[11px]">PORT</code>, "Example value": <code className="text-zinc-600 font-['DM_Mono'] text-[11px]">3000</code>, Notes: "Should match port set in deployment config" },
                { Variable: <code className="text-[#0057FF] font-['DM_Mono'] text-[11px]">NODE_ENV</code>, "Example value": <code className="text-zinc-600 font-['DM_Mono'] text-[11px]">production</code>, Notes: "Enables production optimisations in most frameworks" },
                { Variable: <code className="text-[#0057FF] font-['DM_Mono'] text-[11px]">API_KEY</code>, "Example value": <code className="text-zinc-600 font-['DM_Mono'] text-[11px]">sk-...</code>, Notes: "Any third-party API secret" },
              ]} />
              <WarnBox title="Localhost won't work inside containers">
                Your app runs inside a Docker container. If your database is on your host machine, using <code className="text-red-600 font-['DM_Mono'] text-[11px]">127.0.0.1</code> or <code className="text-red-600 font-['DM_Mono'] text-[11px]">localhost</code> in the connection URL will fail — the container can't reach the host that way.
                <br /><br />
                Use these instead:
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                  <div className="p-4 bg-zinc-950/90 border border-zinc-800">
                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block font-['DM_Mono'] mb-1">Windows / macOS</span>
                    <code className="text-cyan-400 font-['DM_Mono'] text-[11px]">mongodb://host.docker.internal:27017/db</code>
                  </div>
                  <div className="p-4 bg-zinc-950/90 border border-zinc-800">
                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block font-['DM_Mono'] mb-1">Linux</span>
                    <code className="text-cyan-400 font-['DM_Mono'] text-[11px]">mongodb://172.17.0.1:27017/db</code>
                  </div>
                </div>
                <br />
                If your database is hosted externally (MongoDB Atlas, Neon, PlanetScale etc.) this doesn't apply — just use the connection string they provide.
              </WarnBox>
              <TipBox>
                Update env vars anytime from your service page. Changes take effect on the next deploy — click <span className="text-zinc-950 font-bold">Redeploy</span> after saving to apply immediately.
              </TipBox>
            </section>

            {/* Section 7 — Commands */}
            <section id="commands" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={Code2} number="07" title="Build & Start Commands" />
              <p className="text-sm text-zinc-650 leading-relaxed font-sans">
                Shipyard runs a <span className="text-zinc-950 font-bold">build command</span> once to install deps and compile, then a <span className="text-zinc-950 font-bold">start command</span> to run your app.
              </p>
              {[
                { lang: "Node.js / Express", build: "npm install", start: "node index.js   # or: node server.js, node src/app.js" },
                { lang: "Next.js", build: "npm install && npm run build", start: "npm start   # runs: next start" },
                { lang: "React / Vite (static)", build: "npm install && npm run build", start: "# Leave blank — Shipyard serves the /dist folder automatically" },
                { lang: "Python / FastAPI", build: "pip install -r requirements.txt", start: "uvicorn main:app --host 0.0.0.0 --port 8000" },
              ].map((c) => (
                <div key={c.lang}>
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-['DM_Mono'] mb-1">{c.lang}</p>
                  <CodeBlock>{`# Build command\n${c.build}\n\n# Start command\n${c.start}`}</CodeBlock>
                </div>
              ))}
              <WarnBox title="Always bind to 0.0.0.0">
                Your app must listen on <code className="text-red-600 font-['DM_Mono'] text-[11px]">0.0.0.0</code>, not <code className="text-red-600 font-['DM_Mono'] text-[11px]">localhost</code> or <code className="text-red-600 font-['DM_Mono'] text-[11px]">127.0.0.1</code>. Binding to localhost inside a container means Shipyard can't route traffic to your app.
                <br /><br />
                Express: <code className="text-zinc-700 font-['DM_Mono'] text-[11px]">app.listen(PORT, '0.0.0.0')</code><br />
                FastAPI: <code className="text-zinc-700 font-['DM_Mono'] text-[11px]">uvicorn main:app --host 0.0.0.0</code>
              </WarnBox>
            </section>

            {/* Section 8 — Logs */}
            <section id="logs" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={Terminal} number="08" title="Logs & Telemetry" />
              <p className="text-sm text-zinc-650 leading-relaxed font-sans">
                Shipyard streams real-time logs from your container using SSE (Server-Sent Events). No refresh needed — logs appear the moment they're emitted.
              </p>
              <div className="border border-zinc-300 bg-[#09090b] divide-y divide-zinc-800 font-['DM_Mono'] text-[11px]">
                {[
                  { tag: "APP", tagColor: "text-[#0057FF] bg-[#0057FF]/10", time: "12:04:03", msg: "Server listening on port 3000" },
                  { tag: "APP", tagColor: "text-[#0057FF] bg-[#0057FF]/10", time: "12:04:05", msg: "MongoDB connected successfully" },
                  { tag: "ERR", tagColor: "text-red-400 bg-red-500/10", time: "12:04:07", msg: "ECONNREFUSED 127.0.0.1:27017 — use host.docker.internal instead" },
                  { tag: "SYS", tagColor: "text-emerald-400 bg-emerald-500/10", time: "12:04:09", msg: "CPU: 3.2% | RAM: 48 MB / 512 MB | NET ↑ 1.2 KB/s ↓ 0.4 KB/s" },
                ].map((l, i) => (
                  <div key={i} className="flex items-start gap-3 px-4 py-2.5">
                    <span className={`text-[9px] font-black px-1.5 py-0.5 flex-shrink-0 ${l.tagColor}`}>{l.tag}</span>
                    <span className="text-zinc-500 flex-shrink-0 w-14">{l.time}</span>
                    <span className="text-zinc-300">{l.msg}</span>
                  </div>
                ))}
              </div>
              <KVTable rows={[
                { Tag: <span className="text-[#0057FF] font-['DM_Mono'] text-[11px] font-bold">[APP]</span>, "What it means": "Standard output from your app — console.log, print(), info messages" },
                { Tag: <span className="text-red-600 font-['DM_Mono'] text-[11px] font-bold">[ERR]</span>, "What it means": "Error output (stderr) — crashes, unhandled exceptions, connection failures" },
                { Tag: <span className="text-emerald-600 font-['DM_Mono'] text-[11px] font-bold">[SYS]</span>, "What it means": "Container system metrics — CPU %, RAM usage in MB, network in/out KB/s" },
              ]} />
              <TipBox>
                If your app crashes and logs show nothing, check for a missing <code className="text-zinc-900 font-['DM_Mono'] text-[11px]">start</code> script in package.json, or a port binding error. SYS logs showing CPU at 100% usually means a crash loop.
              </TipBox>
            </section>

            {/* Section 9 — Controls */}
            <section id="controls" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={RefreshCcw} number="09" title="Service Controls" />
              <p className="text-sm text-zinc-650 leading-relaxed font-sans">
                Control your deployment lifecycle from the service detail page:
              </p>
              <div className="divide-y divide-zinc-200/60">
                {[
                  { badge: "Redeploy", color: "text-[#0057FF] bg-[#0057FF]/10", title: "Pull latest code and rebuild", desc: "Shipyard pulls the latest commits from your repo, clears the old build, reinstalls dependencies, rebuilds the Docker image, and starts a new container. Your old container keeps running until the new one is ready — zero downtime." },
                  { badge: "Suspend", color: "text-amber-700 bg-amber-500/10", title: "Stop the running container", desc: "Immediately stops your container. Config, env vars, and logs are preserved. Use this to save resources when you don't need the service running. Resume anytime with Redeploy." },
                  { badge: "Rollback", color: "text-emerald-700 bg-emerald-500/10", title: "Restore a previous working version", desc: "Shipyard keeps past Docker images cached. If a new deploy breaks your app, click Rollback next to any past deployment to instantly switch back — no rebuild needed, takes seconds." },
                  { badge: "Delete", color: "text-red-700 bg-red-500/10", title: "Permanently remove the service", desc: "Stops the container, removes the Docker image, frees the assigned port, and deletes all deployment records. This cannot be undone." },
                ].map((c) => (
                  <div key={c.badge} className="flex gap-4 py-4">
                    <span className={`text-[9px] font-black px-2 py-1 flex-shrink-0 font-['DM_Mono'] uppercase tracking-widest h-fit mt-0.5 ${c.color}`}>{c.badge}</span>
                    <div>
                      <p className="text-sm font-semibold text-zinc-900 font-['Outfit'] mb-1">{c.title}</p>
                      <p className="text-xs text-zinc-500 font-['Outfit'] leading-relaxed">{c.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 10 — History */}
            <section id="history" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={History} number="10" title="Deployment History" />
              <p className="text-sm text-zinc-650 leading-relaxed font-sans">
                Every deploy is saved with its status and timestamp. View it in the History tab on your service page.
              </p>
              <KVTable rows={[
                { Status: <span className="text-emerald-600 font-['DM_Mono'] text-[11px] font-bold">● live</span>, Meaning: "Container is running and serving traffic" },
                { Status: <span className="text-[#0057FF] font-['DM_Mono'] text-[11px] font-bold">● building</span>, Meaning: "Currently cloning repo and building Docker image" },
                { Status: <span className="text-amber-600 font-['DM_Mono'] text-[11px] font-bold">● queued</span>, Meaning: "Waiting for a build worker to become available" },
                { Status: <span className="text-red-655 font-['DM_Mono'] text-[11px] font-bold">● failed</span>, Meaning: "Build or start failed — check logs for the exact error" },
                { Status: <span className="text-zinc-500 font-['DM_Mono'] text-[11px] font-bold">● stopped</span>, Meaning: "Manually suspended or replaced by a newer deployment" },
              ]} />
              <InfoBox>
                To rollback: open your service page → <span className="text-zinc-950 font-bold">History tab</span> → click <span className="text-zinc-950 font-bold">Rollback</span> next to any past deploy. Shipyard loads that cached image into a new container instantly.
              </InfoBox>
            </section>

            {/* Section 11 — Errors */}
            <section id="errors" className="space-y-4 scroll-mt-24">
              <SectionHeading icon={AlertTriangle} number="11" title="Common Errors & Fixes" />
              <KVTable rows={[
                { Error: <code className="text-red-655 font-['DM_Mono'] text-[11px] font-bold">ECONNREFUSED 127.0.0.1</code>, Cause: "Database URL pointing to localhost inside container", Fix: "Use host.docker.internal (Mac/Win) or 172.17.0.1 (Linux)" },
                { Error: <code className="text-red-655 font-['DM_Mono'] text-[11px] font-bold">Clone failed / 401</code>, Cause: "Private repo with no PAT or expired token", Fix: "Add/renew Personal Access Token in Settings → Integrations" },
                { Error: <code className="text-red-655 font-['DM_Mono'] text-[11px] font-bold">Port already in use</code>, Cause: "Port conflict between services", Fix: "Read PORT from process.env.PORT — don't hardcode it" },
                { Error: <code className="text-red-655 font-['DM_Mono'] text-[11px] font-bold">App not reachable after deploy</code>, Cause: "App binding to localhost instead of 0.0.0.0", Fix: "Change server to listen on 0.0.0.0 explicitly" },
                { Error: <code className="text-red-655 font-['DM_Mono'] text-[11px] font-bold">Next.js build fails — env undefined</code>, Cause: "NEXT_PUBLIC_* vars missing at build time", Fix: "Add them before deploying, then redeploy" },
                { Error: <code className="text-red-655 font-['DM_Mono'] text-[11px] font-bold">Container crash loop (CPU 100%)</code>, Cause: "App exits immediately on start", Fix: "Check ERR logs — usually missing env var or bad DB connection" },
                { Error: <code className="text-red-655 font-['DM_Mono'] text-[11px] font-bold">npm install fails</code>, Cause: "Wrong Node version or package.json not at root", Fix: "Set root directory correctly, or add .nvmrc to pin Node version" },
              ]} />
            </section>

          </div>
        </div>

        {/* Simple Footer */}
        <footer className="border-t border-zinc-200/60 bg-zinc-50 py-8 text-center text-xs text-zinc-500 font-['Outfit'] mt-16">
          <p>© {new Date().getFullYear()} Shipyard Platform. All rights reserved.</p>
        </footer>

      </div>
    </PageTransition>
  );
}
