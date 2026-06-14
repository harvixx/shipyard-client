import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import './Landing.css';
import logoImg from '../assets/logo_processed.png';

const terminalTabsData = [
  {
    cmd: 'shipyard deploy --repo github/my-app --branch main --env production',
    lines: [
      { type: 'white', text: '↳ Authenticating with GitHub... OK' },
      { type: 'info', text: '↳ Detecting stack... Node.js 20 (Vite) + Dockerfile found' },
      { type: 'info', text: '↳ Pulling builder image node:20-alpine... OK' },
      { type: 'info', text: '↳ Building multi-stage container:' },
      { type: 'indent success', text: 'Layer 1/5: base image .......... CACHED' },
      { type: 'indent success', text: 'Layer 2/5: dependencies ........ CACHED' },
      { type: 'indent success', text: 'Layer 3/5: source code ......... DONE (2.4s)' },
      { type: 'indent success', text: 'Layer 4/5: running vite build .. DONE (5.1s)' },
      { type: 'indent success', text: 'Layer 5/5: optimizing bundle ... DONE (1.2s)' },
      { type: 'info', text: '↳ Uploading build assets to edge registry... OK (3.8s)' },
      { type: 'info', text: '↳ Provisioning container instance (US-East)... OK' },
      { type: 'info', text: '↳ Routing SSL certificate (Let\'s Encrypt)... ISSUED' },
      { type: 'success font-bold mt-2', text: '✓ Deployment complete! URL: https://my-app.shipyard.run' }
    ]
  },
  {
    cmd: 'shipyard logs --follow --app my-app-production',
    lines: [
      { type: 'white', text: '[system] SSE stream connected. Listening for events...' },
      { type: 'info', text: '[server] [21:04:12] GET /index.html - 200 OK (12ms) - IP 192.168.1.1' },
      { type: 'info', text: '[server] [21:04:13] GET /assets/index.js - 200 OK (8ms)' },
      { type: 'info', text: '[server] [21:04:15] POST /api/v1/auth/login - 200 OK (45ms)' },
      { type: 'dim indent', text: '↳ SELECT * FROM users WHERE email = \'dev@shipyard.run\'' },
      { type: 'dim indent', text: '↳ Query duration: 2.1ms (Cached)' },
      { type: 'info', text: '[server] [21:04:18] GET /api/v1/projects - 200 OK (110ms)' },
      { type: 'dim indent', text: '↳ SELECT * FROM projects WHERE owner_id = 90122' },
      { type: 'info', text: '[server] [21:04:22] POST /api/v1/deployments - 201 Created (182ms)' },
      { type: 'white', text: '[system] Triggering webhooks for channel: #deployments' },
      { type: 'success', text: '[server] [21:04:25] GET /ws/live-stream - 101 Switching Protocols' }
    ]
  },
  {
    cmd: 'shipyard docker build --file ./Dockerfile --tag registry.shipyard.run/my-app:latest',
    lines: [
      { type: 'white', text: 'Sending build context to Docker daemon  24.5MB' },
      { type: 'info', text: 'Step 1/7 : FROM node:20-alpine AS builder' },
      { type: 'dim', text: ' ---> 18456de90382' },
      { type: 'info', text: 'Step 2/7 : WORKDIR /app' },
      { type: 'dim', text: ' ---> Using cache' },
      { type: 'info', text: 'Step 3/7 : COPY package*.json ./' },
      { type: 'dim', text: ' ---> Using cache' },
      { type: 'info', text: 'Step 4/7 : RUN npm ci --only=production' },
      { type: 'info', text: ' ---> Running in a7b8c9d0...' },
      { type: 'success', text: ' ---> OK (12.4s)' },
      { type: 'info', text: 'Step 5/7 : COPY . .' },
      { type: 'dim', text: ' ---> 29d38c92a10d' },
      { type: 'info', text: 'Step 6/7 : RUN npm run build' },
      { type: 'success', text: ' ---> OK (8.7s)' },
      { type: 'info', text: 'Step 7/7 : CMD ["node", "dist/server.js"]' },
      { type: 'white', text: 'Successfully built 29d38c92a10d' },
      { type: 'success', text: 'Successfully tagged registry.shipyard.run/my-app:latest' },
      { type: 'success font-bold mt-2', text: '[system] Container started on port 3000. Health check: PASSED' }
    ]
  },
  {
    cmd: 'shipyard rollback --app my-app-production --trigger "health-check-fail"',
    lines: [
      { type: 'white', text: '[system] Deploying release v42 (commit f38a291)...' },
      { type: 'white', text: '[system] Running container health checks (timeout 30s):' },
      { type: 'warn indent', text: 'Attempt 1/3: GET http://localhost:3000/health ... Failed (500)' },
      { type: 'warn indent', text: 'Attempt 2/3: GET http://localhost:3000/health ... Failed (500)' },
      { type: 'warn indent', text: 'Attempt 3/3: GET http://localhost:3000/health ... Failed (500)' },
      { type: 'warn font-bold', text: '⚠️ Health check failed 3 times. Release v42 is UNHEALTHY.' },
      { type: 'white', text: '[system] Initiating automatic rollback to last stable release (v41)...' },
      { type: 'info', text: '[system] Routing traffic back to container c9b8a7d (v41)... OK' },
      { type: 'success font-bold mt-2', text: '✓ Rollback successful. Service restored to stable v41.' }
    ]
  }
];

const row1Items = [
  "DEPLOY ANYTHING",
  "SHIP FASTER",
  "SCALE INSTANTLY",
  "BUILD WITHOUT LIMITS",
  "ZERO YAML",
  "PUSH CODE",
  "GO LIVE",
  "DOCKER NATIVE"
];

const row2Items = [
  "CI/CD REVOLUTION",
  "DEVELOPER FIRST",
  "CONTAINER NATIVE",
  "INSTANT ROLLBACK",
  "LIVE LOG STREAM",
  "ZERO DOWNTIME",
  "AUTO DEPLOY",
  "EDGE NETWORK"
];

export default function Landing() {
  const [darkNav, setDarkNav] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [openFaq, setOpenFaq] = useState(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const scrollRef = useRef(null);
  const canvasRef = useRef(null);
  const techTrackRef = useRef(null);

  const [isAboutVisible, setIsAboutVisible] = useState(false);
  const [countTime, setCountTime] = useState(0);
  const [countUptime, setCountUptime] = useState(0.0);
  const aboutRef = useRef(null);
  const row1InnerRef = useRef(null);
  const row2InnerRef = useRef(null);

  // About Section Scroll Observer
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          setIsAboutVisible(true);
          observer.disconnect();
        }
      });
    }, { threshold: 0.2 });

    if (aboutRef.current) {
      observer.observe(aboutRef.current);
    }
    return () => observer.disconnect();
  }, []);

  // About Section Stats Count Up Animation
  useEffect(() => {
    if (!isAboutVisible) return;

    const duration = 1500; // 1500ms
    const delay = 1000; // 1000ms delay (600ms after divider starts)
    let startTime = null;

    const easeOutQuad = (t) => t * (2 - t);
    let rafId;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;

      if (elapsed >= delay) {
        const animProgress = Math.min((elapsed - delay) / duration, 1);
        const easedProgress = easeOutQuad(animProgress);
        
        setCountTime(Math.floor(easedProgress * 23));
        setCountUptime(Number((easedProgress * 99.9).toFixed(1)));

        if (animProgress >= 1) {
          setCountTime(23);
          setCountUptime(99.9);
          return; // done
        }
      }
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isAboutVisible]);


  // Tech Stack Scroll Animation
  useEffect(() => {
    const handleScroll = () => {
      if (techTrackRef.current) {
        const scrollY = window.scrollY;
        techTrackRef.current.style.transform = `translateX(${-scrollY * 0.6}px)`;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Marquee Scroll Animation (Scroll-Triggered Only)
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const factor = 0.03; // Controls scrolling speed/sensitivity
      const percentage = (scrollY * factor) % 50;

      if (row1InnerRef.current) {
        row1InnerRef.current.style.transform = `translateX(-${percentage}%)`;
      }
      if (row2InnerRef.current) {
        row2InnerRef.current.style.transform = `translateX(calc(-50% + ${percentage}%))`;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initialize positions on mount

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Inject Fonts
  useEffect(() => {
    const linkId = 'shipyard-landing-fonts';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.href = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Mono:wght@300;400;500&family=Inter:wght@400;600;700&family=Outfit:wght@400;900&display=swap';
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
  }, []);

  // Navbar Scroll
  useEffect(() => {
    const handleScroll = () => {
      setDarkNav(window.scrollY > window.innerHeight * 0.6);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Scroll Reveal Observer
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('visible'); }
      });
    }, { threshold: 0.12 });
    
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // This state and hook manages line-by-line terminal printing animation
  const [visibleLines, setVisibleLines] = useState(0);

  useEffect(() => {
    setVisibleLines(0);
    const linesCount = terminalTabsData[activeTab]?.lines.length || 0;
    let current = 0;
    const interval = setInterval(() => {
      current++;
      setVisibleLines(current);
      if (current >= linesCount) {
        clearInterval(interval);
      }
    }, 250);
    return () => clearInterval(interval);
  }, [activeTab]);

  // Testimonial Scroll
  const scrollTestimonials = (direction) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: direction * 484, behavior: 'smooth' });
    }
  };

  const handleTestimonialsScroll = (e) => {
    const el = e.target;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll > 0) {
      setScrollProgress((el.scrollLeft / maxScroll) * 100);
    }
  };

  // Custom Cursor & Magnetic Logic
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

    // Give react time to render DOM elements before attaching element-specific listeners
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

  // Particle Canvas Repel Logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let W, H, particles = [];
    let mx = -9999, my = -9999;
    let heroRect;
    let rafId;

    const PARTICLE_COUNT = 120;
    const REPEL_RADIUS = 130;
    const REPEL_STRENGTH = 6000;
    const RETURN_SPEED = 0.055;
    const DAMPING = 0.78;
    const VISIBILITY_RADIUS = 220;

    const COLORS = [
      'rgba(80,80,220,',
      'rgba(100,60,200,',
      'rgba(60,100,240,',
      'rgba(120,80,210,',
      'rgba(40,40,180,',
    ];

    const initParticles = () => {
      particles = [];
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const ox = Math.random() * W;
        const oy = Math.random() * H;
        const r = 1.5 + Math.random() * 2;
        const col = COLORS[Math.floor(Math.random() * COLORS.length)];
        const opacity = 0.35 + Math.random() * 0.55;
        particles.push({ ox, oy, x: ox, y: oy, vx: 0, vy: 0, r, col, opacity });
      }
    };

    const resize = () => {
      const header = document.querySelector('.hero');
      if (!header) return;
      heroRect = header.getBoundingClientRect();
      W = canvas.width = heroRect.width;
      H = canvas.height = heroRect.height;
      initParticles();
    };

    const drawParticle = (p, opacity) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.col + opacity + ')';
      ctx.fill();
      ctx.restore();
    };

    const animate = () => {
      ctx.clearRect(0, 0, W, H);
      const header = document.querySelector('.hero');
      if (header) {
        const rect = header.getBoundingClientRect();
        const relX = mx - rect.left;
        const relY = my - rect.top;

        for (const p of particles) {
          const dx = relX - p.x;
          const dy = relY - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < REPEL_RADIUS && dist > 0) {
            const force = (REPEL_RADIUS - dist) / REPEL_RADIUS;
            const strength = REPEL_STRENGTH * force * force / (dist + 1);
            p.vx -= (dx / dist) * strength * 0.016;
            p.vy -= (dy / dist) * strength * 0.016;
          }

          p.vx += (p.ox - p.x) * RETURN_SPEED;
          p.vy += (p.oy - p.y) * RETURN_SPEED;
          p.vx *= DAMPING;
          p.vy *= DAMPING;
          p.x += p.vx;
          p.y += p.vy;

          let renderedOpacity = 0;
          if (mx > -9000) {
            const ratio = Math.max(0, 1 - dist / VISIBILITY_RADIUS);
            renderedOpacity = p.opacity * ratio;
          }

          if (renderedOpacity > 0.01) {
            drawParticle(p, renderedOpacity);
          }
        }
      }
      rafId = requestAnimationFrame(animate);
    };

    const handleGlobalMouseMove = (e) => { mx = e.clientX; my = e.clientY; };
    const handleGlobalMouseLeave = () => { mx = -9999; my = -9999; };

    document.addEventListener('mousemove', handleGlobalMouseMove);
    document.addEventListener('mouseleave', handleGlobalMouseLeave);
    window.addEventListener('resize', resize);
    
    resize();
    animate();

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseleave', handleGlobalMouseLeave);
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Hero Parallax Animation (Tilt & Floating Cards)
  useEffect(() => {
    const heroInner = document.querySelector('.hero-inner');
    const commandBar = document.querySelector('.command-bar');
    const cards = document.querySelectorAll('.float-card');
    if (!heroInner) return;

    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;

      heroInner.style.transform = `
        rotateX(${y * -2}deg)
        rotateY(${x * 2}deg)
      `;

      if (commandBar) {
        commandBar.style.transform = `translate(${x * 8}px, ${y * 8}px)`;
        commandBar.style.boxShadow = `${12 + x * 8}px ${12 + y * 8}px 0 #0057ff`;
      }

      cards.forEach((card) => {
        const speed = Number(card.dataset.speed) || 0;
        card.style.transform = `translate(${x * speed}px, ${y * speed}px)`;
      });
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // getProgressBar removed

  return (
    <div className="landing-page">
      <div id="cursor-dot"></div>
      <div id="cursor-ring"></div>

      <nav id="navbar" className={darkNav ? 'dark-nav' : ''}>
        <Link className="nav-logo" to="/">
          <img src={logoImg} alt="Shipyard" className="nav-logo-img" />
        </Link>
        <ul className="nav-links">
          <li><a href="/#features">Features</a></li>
          <li><a href="/#about">About</a></li>
          <li><a href="/#how">How It Works</a></li>
          <li><Link to="/documentation">Docs</Link></li>
        </ul>
        <div className="nav-ctas">
          <Link to="/login" className="btn-ghost magnetic">Sign In</Link>
          <Link to="/dashboard" className="btn-primary magnetic">Deploy Now →</Link>
        </div>
      </nav>

      <header className="hero">
        <canvas ref={canvasRef} id="particle-canvas" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0 }}></canvas>
        <div className="bg-grid"></div>
        
        <div className="interactive-layer">
          <div className="float-card card-1" data-speed="20">BUILD PASSED ✓</div>
          <div className="float-card card-2" data-speed="-24">99.9% UPTIME</div>
          <div className="float-card card-3" data-speed="16">3 SERVERS ACTIVE</div>
          <div className="float-card card-4" data-speed="-18">LIVE URL READY</div>
        </div>

        <div className="hero-inner">
          <div className="hero-left">
            <p className="hero-eyebrow">Cloud Deployment · Reimagined</p>
            <h1 className="hero-h1">
              <span className="solid">SHIPYARD</span>
              <span className="outline">PUSH CODE.</span>
              <span className="outline">GO LIVE.</span>
            </h1>
            <p className="hero-sub">
              Fast. Containerized. Developer-First.<br />
              The command center for teams that ship.
            </p>
            
            <div className="hero-ctas">
              <Link to="/login" className="btn-primary magnetic" style={{ fontSize: '13px', padding: '14px 36px', textDecoration: 'none' }}>Start Deploying — Free</Link>
              <a href="#features" className="btn-ghost magnetic" style={{ fontSize: '13px', padding: '14px 28px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', backgroundColor: '#fff' }}>Explore Features</a>
            </div>
            <div className="hero-checks">
              <div className="hero-check-item">
                <div className="hero-check-icon">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
                No Credit Card
              </div>
              <div className="hero-check-item">
                <div className="hero-check-icon">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
                1-Minute Deploys
              </div>
              <div className="hero-check-item">
                <div className="hero-check-icon">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
                Built for Teams
              </div>
            </div>
          </div>
        </div>

        <div className="hero-bottom-tech" style={{ overflow: 'hidden' }}>
          <div className="hero-tech-track" ref={techTrackRef} style={{ display: 'flex', alignItems: 'center', gap: '48px', width: 'max-content', willChange: 'transform' }}>
            {[...Array(6)].map((_, i) => (
              <React.Fragment key={i}>
                <div className="tech-item">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                  NODE.JS
                </div>
                <div className="tech-divider"></div>
                <div className="tech-item">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                  REACT
                </div>
                <div className="tech-divider"></div>
                <div className="tech-item">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path></svg>
                  GITHUB
                </div>
                <div className="tech-divider"></div>
                <div className="tech-item">
                   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
                  NEXT.JS
                </div>
                {i < 5 && <div className="tech-divider"></div>}
              </React.Fragment>
            ))}
          </div>
        </div>
      </header>

      <section id="features" className="section-product reveal">
        <div className="product-header-redesign">
          <div className="header-left">
            <p className="product-eyebrow">INTRODUCTION TO SHIPYARD</p>
            <h2 className="product-title">
              {["THE", "LAST", "DEPLOY", "TOOL"].map((word, idx) => (
                <span key={idx} className="word-wrapper">
                  <span className="word" style={{ transitionDelay: `${idx * 80}ms` }}>{word}</span>
                </span>
              ))}
              <br />
              {["YOU'LL", "EVER", "NEED"].map((word, idx) => (
                <span key={idx + 4} className="word-wrapper">
                  <span className="word" style={{ transitionDelay: `${(idx + 4) * 80}ms` }}>{word}</span>
                </span>
              ))}
            </h2>
          </div>
          <div className="header-right">
            <div className="product-tabs">
              {['One-Click Deploy', 'SSE Log Streaming', 'Docker Native', 'Auto-Rollback'].map((tab, i) => (
                <button key={i} className={`tab ${activeTab === i ? 'active' : ''}`} onClick={() => setActiveTab(i)}>{tab}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="features-divider"></div>

        <div className="product-grid">
          <div className="terminal">
            <div className="terminal-bar">
              <div className="terminal-controls">
                <div className="dot r"></div>
                <div className="dot y"></div>
                <div className="dot g"></div>
              </div>
              <div className="terminal-label">
                <span className="terminal-status-dot"></span>
                SHIPYARD DEPLOY ENGINE — LIVE
              </div>
            </div>
            <div className="terminal-body">
              <div key={activeTab} className="terminal-body-content">
                <div className="terminal-line">
                  <span className="t-dim">$</span> <span className="t-cmd">{terminalTabsData[activeTab]?.cmd}</span>
                  {visibleLines === 0 && <span className="cursor"></span>}
                </div>
                {terminalTabsData[activeTab]?.lines.slice(0, visibleLines).map((line, idx) => {
                  let lineClass = 'terminal-line';
                  if (line.type.includes('white')) lineClass += ' t-white';
                  if (line.type.includes('success')) lineClass += ' t-success';
                  if (line.type.includes('warn')) lineClass += ' t-warn';
                  if (line.type.includes('dim')) lineClass += ' t-dim';
                  if (line.type.includes('indent')) lineClass += ' t-indent';
                  
                  return (
                    <div key={idx} className={lineClass}>
                      {line.text}
                      {idx === visibleLines - 1 && <span className="cursor"></span>}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="terminal-progress-bar" style={{ width: `${(visibleLines / (terminalTabsData[activeTab]?.lines.length || 1)) * 100}%` }}></div>
          </div>
          <div className="feat-cards">
            {[
              { icon: '⚡', title: 'ONE-CLICK DEPLOY', desc: 'Connect your GitHub repo. Every push to main triggers an automatic, zero-downtime deployment pipeline.' },
              { icon: '📡', title: 'SSE LOG STREAMING', desc: 'Watch your build logs stream live in real-time via Server-Sent Events. No more refreshing the page.' },
              { icon: '🐳', title: 'DOCKER NATIVE', desc: 'Full multi-stage build support. Bring your own Dockerfile, or let Shipyard auto-detect your stack.' },
              { icon: '🔁', title: 'AUTO-ROLLBACK', desc: 'Health check fails? We instantly revert to the last stable container. Always safe by default.' }
            ].map((feat, i) => (
              <div key={i} className={`feat-card ${activeTab === i ? 'active' : ''}`} onClick={() => setActiveTab(i)}>
                <div className="feat-icon">{feat.icon}</div>
                <div className="feat-title">{feat.title}</div>
                <div className="feat-desc">{feat.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" ref={aboutRef} className={`section-about ${isAboutVisible ? 'visible' : ''}`}>
        <div className="about-watermark" aria-hidden="true">SHIPYARD</div>
        <div className="about-content">
          <p className="about-eyebrow">About Shipyard</p>
          <h2 className="about-title">
            <span className="about-title-line" style={{ display: 'block', overflow: 'hidden' }}>
              {["WELCOME", "TO", "SHIPYARD"].map((word, idx) => (
                <span key={idx} className="about-word-wrapper">
                  <span className="about-word" style={{ transitionDelay: `${idx * 60}ms` }}>{word}</span>
                </span>
              ))}
            </span>
            <span className="about-title-line" style={{ display: 'block', overflow: 'hidden' }}>
              {["WHERE", "CODE", "MEETS", "CLOUD"].map((word, idx) => (
                <span key={idx} className="about-word-wrapper">
                  <span className="about-word" style={{ transitionDelay: `${(idx + 3) * 60}ms` }}>{word}</span>
                </span>
              ))}
            </span>
          </h2>
          <p className="about-body">
            Tired of YAML hell? We built Shipyard for developers who move fast and deploy faster.
            No DevOps PhD required. Push your code, watch it go live — containerized, scalable,
            production-ready. This is more than a platform. This is your launchpad.
          </p>
          <div className="about-stats-divider-horizontal"></div>
          <div className="about-stats-row">
            <div className="about-stat-item">
              <div className="stat-number">{countTime}S</div>
              <div className="stat-label">Avg Deploy Time</div>
            </div>
            <div className="about-stat-divider"></div>
            <div className="about-stat-item">
              <div className="stat-number">{countUptime.toFixed(1)}%</div>
              <div className="stat-label">Uptime SLA</div>
            </div>
            <div className="about-stat-divider"></div>
            <div className="about-stat-item">
              <div className="stat-number">0</div>
              <div className="stat-label">YAML Required</div>
            </div>
          </div>
        </div>
      </section>

      <section className="marquee-section">
        <div className="marquee-row" id="row1">
          <div ref={row1InnerRef} className="marquee-inner">
            {[...row1Items, ...row1Items].map((text, i) => (
              <React.Fragment key={i}>
                <span className="marquee-item">{text}</span>
                <span className="marquee-sep">·</span>
              </React.Fragment>
            ))}
          </div>
        </div>
        <div className="marquee-row row-reverse" id="row2">
          <div ref={row2InnerRef} className="marquee-inner">
            {[...row2Items, ...row2Items].map((text, i) => (
              <React.Fragment key={i}>
                <span className="marquee-item">{text}</span>
                <span className="marquee-sep">·</span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="section-steps reveal">
        <p className="steps-eyebrow">Pipeline Architecture</p>
        <h2 className="steps-title">ZERO TO PRODUCTION<br />IN THREE STEPS</h2>
        <div className="steps-grid">
          <div className="step">
            <div className="step-dot"></div>
            <div className="step-num">01</div>
            <div className="step-title">Connect Your Repo</div>
            <div className="step-desc">Link GitHub, GitLab, or Bitbucket. Shipyard watches your branches and auto-detects your stack.</div>
            <div className="step-graphic">
              <svg viewBox="0 0 200 80" className="graphic-svg">
                <rect x="15" y="25" width="40" height="30" rx="4" fill="none" stroke="#0057FF" strokeWidth="1.5" />
                <text x="35" y="44" fontFamily="monospace" fontSize="8" fill="#0057FF" textAnchor="middle">REPO</text>
                <path d="M 55 40 L 145 40" stroke="rgba(0,0,0,0.1)" strokeWidth="1.5" strokeDasharray="4 3" />
                <path d="M 55 40 L 145 40" stroke="#0057FF" strokeWidth="1.5" className="draw-path" />
                <circle cx="145" cy="40" r="4" fill="#0057FF" className="pulse-dot" />
                <path d="M 100 40 Q 120 15 140 15" stroke="#0057FF" strokeWidth="1.5" strokeDasharray="4 3" className="branch-path" fill="none" />
                <circle cx="140" cy="15" r="3" fill="#0057FF" className="pulse-dot-delay" />
              </svg>
            </div>
          </div>
          <div className="step">
            <div className="step-dot"></div>
            <div className="step-num">02</div>
            <div className="step-title">Configure & Build</div>
            <div className="step-desc">Set env vars, pick your runtime, define your Dockerfile. One screen. Done in 60 seconds.</div>
            <div className="step-graphic">
              <svg viewBox="0 0 200 80" className="graphic-svg">
                <rect x="20" y="10" width="160" height="60" rx="6" fill="#0c0c0c" stroke="rgba(0,0,0,0.05)" strokeWidth="1" />
                <circle cx="32" cy="20" r="2" fill="#ff5f56" />
                <circle cx="38" cy="20" r="2" fill="#ffbd2e" />
                <circle cx="44" cy="20" r="2" fill="#27c93f" />
                <rect x="32" y="32" width="60" height="3" rx="1.5" fill="rgba(255,255,255,0.15)" className="build-line-1" />
                <rect x="32" y="40" width="100" height="3" rx="1.5" fill="rgba(255,255,255,0.15)" className="build-line-2" />
                <rect x="32" y="48" width="80" height="3" rx="1.5" fill="#0057FF" className="build-line-3" />
                <circle cx="155" cy="40" r="8" fill="none" stroke="rgba(0,87,255,0.2)" strokeWidth="2" />
                <circle cx="155" cy="40" r="8" fill="none" stroke="#0057FF" strokeWidth="2" strokeDasharray="12 12" className="spin-circle" />
              </svg>
            </div>
          </div>
          <div className="step">
            <div className="step-dot"></div>
            <div className="step-num">03</div>
            <div className="step-title">Go Live</div>
            <div className="step-desc">Hit deploy. Shipyard builds, containerizes, and pushes to edge nodes. You get a live URL in seconds.</div>
            <div className="step-graphic">
              <svg viewBox="0 0 200 80" className="graphic-svg">
                <rect x="75" y="15" width="50" height="35" rx="5" fill="none" stroke="#0057FF" strokeWidth="1.5" />
                <line x1="85" y1="25" x2="115" y2="25" stroke="#0057FF" strokeWidth="1" />
                <line x1="85" y1="32" x2="115" y2="32" stroke="#0057FF" strokeWidth="1" />
                <line x1="85" y1="39" x2="115" y2="39" stroke="#0057FF" strokeWidth="1" />
                <circle cx="115" cy="25" r="1.5" fill="#27c93f" className="led-blink" />
                <circle cx="115" cy="32" r="1.5" fill="#27c93f" className="led-blink-delay" />
                <path d="M 65 32 A 25 25 0 0 0 65 18" fill="none" stroke="#0057FF" strokeWidth="1.5" className="wave-left-1" />
                <path d="M 55 37 A 35 35 0 0 0 55 13" fill="none" stroke="rgba(0,87,255,0.4)" strokeWidth="1.5" className="wave-left-2" />
                <path d="M 135 18 A 25 25 0 0 1 135 32" fill="none" stroke="#0057FF" strokeWidth="1.5" className="wave-right-1" />
                <path d="M 145 13 A 35 35 0 0 1 145 37" fill="none" stroke="rgba(0,87,255,0.4)" strokeWidth="1.5" className="wave-right-2" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      <section className="section-test reveal">
        <div className="test-header">
          <div className="test-header-left">
            <span className="test-eyebrow">USER STORIES</span>
            <h2 className="test-title">
              <span className="test-title-line-mask">
                <span className="test-title-line">TRUSTED BY THE</span>
              </span>
              <span className="test-title-line-mask">
                <span className="test-title-line test-title-outline">MODERN STACK</span>
              </span>
            </h2>
          </div>
          <div className="test-header-right">
            <div className="test-progress-container">
              <div className="test-progress-bar" style={{ width: `${scrollProgress}%` }}></div>
            </div>
            <div className="test-nav">
              <button className="test-btn" onClick={() => scrollTestimonials(-1)}>←</button>
              <button className="test-btn" onClick={() => scrollTestimonials(1)}>→</button>
            </div>
          </div>
        </div>
        <div 
          className="test-scroll" 
          ref={scrollRef}
          onScroll={handleTestimonialsScroll}
        >
          {[
            { q: "Shipyard cut our deployment time from 20 minutes to under a minute. Push to main, live in seconds. It just works.", init: "AR", name: "Arjun Mehta", role: "CTO @ DevStack" },
            { q: "Finally a platform that doesn't require a DevOps engineer to set up. The SSE log streaming alone is worth switching for.", init: "SL", name: "Sarah Lin", role: "Indie Developer" },
            { q: "Pushed our Node backend, got a live URL in 18 seconds. I nearly cried. Docker-native support is exactly what we needed.", init: "TB", name: "Tom Brennan", role: "Founder @ Launchwave" },
            { q: "Treating infrastructure like code without requiring a PhD in Kubernetes. Shipyard is the tool I didn't know I needed.", init: "RK", name: "Ravi Kumar", role: "Engineering Lead @ Nebulab" }
          ].map((t, i) => (
            <div key={i} className="test-card">
              <span className="test-card-index">0{i + 1}</span>
              <div className="test-card-quote-mark">“</div>
              <p className="test-quote">"{t.q}"</p>
              <div className="test-author">
                <div className="test-avatar">{t.init}</div>
                <div>
                  <div className="test-name">{t.name}</div>
                  <div className="test-role">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="faq" className="section-faq reveal">
        <div className="faq-inner">
          <h2 className="faq-title">
            <span className="faq-title-line-mask">
              <span className="faq-title-line">FREQUENTLY ASKED</span>
            </span>
            <span className="faq-title-line-mask">
              <span className="faq-title-line faq-title-outline">QUESTIONS</span>
            </span>
          </h2>
          <div className="faq-list">
            {[
              { q: "What is Shipyard?", a: "Shipyard is a high-performance cloud deployment platform built for containerized apps. We give you the speed of a PaaS with the control of direct infrastructure — no DevOps team required." },
              { q: "How does deployment work?", a: "Connect your repo, and Shipyard monitors for pushes. On every trigger, we build a Docker image, run your tests, and deploy to our global edge network — all streamed live via SSE." },
              { q: "Is Docker required?", a: "We're Docker-native and recommend it for consistency. But we also support Buildpacks for common stacks like Node.js, Python, and Go — zero-config deployments out of the box." },
              { q: "How does auto-rollback work?", a: "Every deploy runs a health check against your defined endpoint. If it fails within 60 seconds, Shipyard instantly reverts your container slot to the last known-good image. Always safe." },
              { q: "Is there a free tier?", a: "Yes. The free tier includes 3 projects, 500 build minutes per month, and a shared domain. No credit card required to start." }
            ].map((f, i) => (
              <div key={i} className="faq-item-wrapper reveal">
                <div className={`faq-item ${openFaq === i ? 'open' : ''}`}>
                  <button className="faq-btn" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                    <span className="faq-q">{f.q}</span>
                    <div className="faq-icon-wrapper">
                      <span className="faq-icon-line faq-line-h"></span>
                      <span className="faq-icon-line faq-line-v"></span>
                    </div>
                  </button>
                  <div className="faq-answer-container">
                    <div className="faq-answer">{f.a}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-cta">
        <div className="cta-watermark" aria-hidden="true">SHIP</div>
        <h2 className="cta-title reveal">
          READY TO<br />
          <span>DEPLOY?</span>
        </h2>
        <Link to="/login" className="btn-cta magnetic reveal reveal-delay-1" style={{ textDecoration: 'none', display: 'inline-block' }}>LAUNCH ON SHIPYARD →</Link>
        <p className="cta-note reveal reveal-delay-2">No credit card required · Unlimited trial · Cancel anytime</p>
      </section>

      <footer>
        <div className="footer-grid">
          <div>
            <div className="footer-brand-name">
              <img src={logoImg} alt="Shipyard" className="footer-logo-img" />
            </div>
            <p className="footer-tagline">The modern standard for cloud deployment and container orchestration.</p>
          </div>
          <div>
            <div className="footer-col-title">Product</div>
            <ul className="footer-links">
              <li><a href="#features">Features</a></li>
              <li><a href="#">Pricing</a></li>
              <li><a href="#">Changelog</a></li>
              <li><a href="#">Infrastructure</a></li>
            </ul>
          </div>
          <div>
            <div className="footer-col-title">Developers</div>
            <ul className="footer-links">
              <li><a href="#">Documentation</a></li>
              <li><a href="#">CLI Reference</a></li>
              <li><a href="#">API Docs</a></li>
              <li><a href="#">Status Page</a></li>
            </ul>
          </div>
          <div>
            <div className="footer-col-title">Company</div>
            <ul className="footer-links">
              <li><a href="#about">About</a></li>
              <li><a href="#">Blog</a></li>
              <li><a href="#">Careers</a></li>
              <li><a href="#">Privacy</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span className="footer-copy">© 2026 Shipyard Cloud. All rights reserved.</span>
          <span className="status-dot">All Systems Operational</span>
        </div>
      </footer>
    </div>
  );
}
