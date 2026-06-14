import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import LoginLoader from "../components/LoginLoader";
import "./Login.css";

// Bootloader states & animation timeline logic
export default function Login() {
  const { user, loading } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const location = useLocation();

  const [isRevealing] = useState(true);
  const [error, setError] = useState("");

  // References for interactive canvas and parallax elements
  const canvasRef = useRef(null);
  const cardRef = useRef(null);
  const pageWrapperRef = useRef(null);

  // Authentication Redirect
  useEffect(() => {
    if (!loading && user) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, loading, navigate]);

  // Handle errors redirected from OAuth or other page evictions
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const queryErr = searchParams.get("error");
    const sessionErr = sessionStorage.getItem("suspension_error");
    const err = queryErr || sessionErr;

    if (err) {
      setError(err);
      sessionStorage.removeItem("suspension_error");
      if (queryErr) {
        navigate(location.pathname, { replace: true });
      }
    }
  }, [location, navigate]);


  // Oauth Handlers
  const handleGoogleLogin = () => {
    window.location.href = "http://localhost:5000/api/auth/google?origin=client";
  };

  const handleGithubLogin = () => {
    window.location.href = "http://localhost:5000/api/auth/github?origin=client";
  };

  // Custom Cursor & Magnetic Interactions
  useEffect(() => {
    if (!isRevealing) return; // Cursor is inactive during boot sequence

    const wrapper = pageWrapperRef.current;
    const dot = document.getElementById("login-cursor-dot");
    const ring = document.getElementById("login-cursor-ring");
    if (!dot || !ring) return;

    let mx = -200, my = -200; // Mouse Client Coordinates
    let dx = -200, dy = -200; // Dot Coordinates
    let rx = -200, ry = -200; // Ring Coordinates
    let isVisible = false;
    let rafId;

    const handleMouseMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!isVisible) {
        dx = mx; dy = my;
        rx = mx; ry = my;
        dot.style.left = dx + "px";
        dot.style.top = dy + "px";
        ring.style.left = rx + "px";
        ring.style.top = ry + "px";
        isVisible = true;
        dot.style.opacity = "1";
        ring.style.opacity = "1";
      }
      if (!rafId) rafId = requestAnimationFrame(animateCursor);
    };

    const handleMouseLeave = () => {
      dot.style.opacity = "0";
      ring.style.opacity = "0";
      isVisible = false;
    };

    const handleMouseEnter = () => {
      dot.style.opacity = "1";
      ring.style.opacity = "1";
      isVisible = true;
    };

    const lerp = (a, b, t) => a + (b - a) * t;

    const animateCursor = () => {
      // Lerp custom cursor coordinates
      dx = lerp(dx, mx, 0.55);
      dy = lerp(dy, my, 0.55);
      dot.style.left = dx + "px";
      dot.style.top = dy + "px";

      rx = lerp(rx, mx, 0.12);
      ry = lerp(ry, my, 0.12);
      ring.style.left = rx + "px";
      ring.style.top = ry + "px";

      // Squish ring on fast drag movements
      const vx = mx - rx;
      const vy = my - ry;
      const speed = Math.sqrt(vx * vx + vy * vy);
      const squish = Math.min(speed * 0.018, 0.35);
      const angle = Math.atan2(vy, vx) * (180 / Math.PI);
      const scaleX = 1 + squish;
      const scaleY = 1 - squish * 0.5;
      ring.style.transform = `translate(-50%, -50%) rotate(${angle}deg) scale(${scaleX}, ${scaleY})`;

      rafId = requestAnimationFrame(animateCursor);
    };

    // Toggle cursor class modifiers on hovering interactive tags
    const handleHoverEnter = () => wrapper?.classList.add("cursor-hover");
    const handleHoverLeave = () => wrapper?.classList.remove("cursor-hover");

    const handleTextEnter = () => {
      if (!wrapper?.classList.contains("cursor-hover")) {
        wrapper?.classList.add("cursor-text");
      }
    };
    const handleTextLeave = () => wrapper?.classList.remove("cursor-text");

    const attachHoverHandlers = () => {
      const elements = wrapper;
      if (!elements) return;

      elements.querySelectorAll("button, a").forEach((el) => {
        el.addEventListener("mouseenter", handleHoverEnter);
        el.addEventListener("mouseleave", handleHoverLeave);
      });
      elements.querySelectorAll("h1, h2, p, span, label").forEach((el) => {
        el.addEventListener("mouseenter", handleTextEnter);
        el.addEventListener("mouseleave", handleTextLeave);
      });
    };

    // Magnetic Button drift physics
    const handleMagneticMove = function (e) {
      const rect = this.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const mdx = (e.clientX - cx) * 0.35;
      const mdy = (e.clientY - cy) * 0.35;
      this.style.transform = `translate(${mdx}px, ${mdy}px)`;
      wrapper?.classList.add("cursor-magnetic");
      wrapper?.classList.remove("cursor-hover");
    };

    const handleMagneticLeave = function () {
      this.style.transform = "translate(0px, 0px)";
      wrapper?.classList.remove("cursor-magnetic");
    };

    const attachMagneticHandlers = () => {
      wrapper?.querySelectorAll(".magnetic").forEach((el) => {
        el.addEventListener("mousemove", handleMagneticMove);
        el.addEventListener("mouseleave", handleMagneticLeave);
      });
    };

    // Global event listeners
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseleave", handleMouseLeave);
    document.addEventListener("mouseenter", handleMouseEnter);

    // Attach immediately on reveal
    attachHoverHandlers();
    attachMagneticHandlers();

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("mouseenter", handleMouseEnter);
      if (wrapper) {
        wrapper.classList.remove(
          "cursor-dark",
          "cursor-hover",
          "cursor-text",
          "cursor-magnetic"
        );
      }
    };
  }, [isRevealing, loading]);

  // Particles canvas repulsion identical to Landing Page
  useEffect(() => {
    if (!isRevealing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let W, H, particles = [];
    let mx = -9999, my = -9999;
    let rafId;

    const PARTICLE_COUNT = 80; // Optimized count for login page canvas size
    const REPEL_RADIUS = 130;
    const REPEL_STRENGTH = 5500;
    const RETURN_SPEED = 0.055;
    const DAMPING = 0.78;
    const VISIBILITY_RADIUS = 200;

    const COLORS = [
      "rgba(80, 80, 220, ",
      "rgba(100, 60, 200, ",
      "rgba(60, 100, 240, ",
      "rgba(120, 80, 210, ",
      "rgba(40, 40, 180, "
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
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      initParticles();
    };

    const drawParticle = (p, opacity) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.col + opacity + ")";
      ctx.fill();
      ctx.restore();
    };

    const animate = () => {
      ctx.clearRect(0, 0, W, H);
      for (const p of particles) {
        const dx = mx - p.x;
        const dy = my - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < REPEL_RADIUS && dist > 0) {
          const force = (REPEL_RADIUS - dist) / REPEL_RADIUS;
          const strength = (REPEL_STRENGTH * force * force) / (dist + 1);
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
      rafId = requestAnimationFrame(animate);
    };

    const handleMouseMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
    };
    const handleMouseLeave = () => {
      mx = -9999;
      my = -9999;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("resize", resize);

    resize();
    animate();

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(rafId);
    };
  }, [isRevealing, loading]);

  // Card Tilt 3D Parallax Effect
  useEffect(() => {
    if (!isRevealing) return;

    const card = cardRef.current;
    const floatCards = document.querySelectorAll(".float-card");
    if (!card) return;

    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2; // Range -1 to 1
      const y = (e.clientY / window.innerHeight - 0.5) * 2; // Range -1 to 1

      // 3D rotation tilt on the primary card
      card.style.transform = `
        rotateX(${y * -7}deg)
        rotateY(${x * 7}deg)
      `;
      card.style.boxShadow = `${16 + x * 8}px ${16 + y * 8}px 0 #0057ff`;

      // Translate floating status cards relative to their speed factor
      floatCards.forEach((c) => {
        const speed = parseFloat(c.getAttribute("data-speed")) || 12;
        c.style.transform = `translate(${x * speed}px, ${y * speed}px)`;
      });
    };

    const handleMouseLeave = () => {
      // Revert tilt on mouse leave
      card.style.transform = "rotateX(0deg) rotateY(0deg)";
      card.style.boxShadow = "16px 16px 0 #0057ff";
      floatCards.forEach((c) => {
        c.style.transform = "translate(0px, 0px)";
      });
    };

    document.addEventListener("mousemove", handleMouseMove);
    card.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      if (card) {
        card.removeEventListener("mouseleave", handleMouseLeave);
      }
    };
  }, [isRevealing, loading]);

  // Redux auth loader screen checks
  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-700 border-t-zinc-300" />
      </div>
    );
  }

  return (
    <LoginLoader>
      <div
        ref={pageWrapperRef}
        className="login-page-wrapper booted"
      >
        {/* Dynamic Cursor Elements */}
        <div id="login-cursor-dot" />
        <div id="login-cursor-ring" />

        {/* Main Login UI */}
        <div className="bg-grid" />
        <canvas ref={canvasRef} id="login-particle-canvas" />

        {/* 3D Floating Status Cards */}
        <div className="interactive-layer">
          <div className="float-card card-1" data-speed="16">
            SYSTEM ACTIVE [ US-EAST ]
          </div>
          <div className="float-card card-2" data-speed="-20">
            BUILD ENGINE: ONLINE
          </div>
          <div className="float-card card-3" data-speed="22">
            DB CONNECTION: STABLE
          </div>
          <div className="float-card card-4" data-speed="-14">
            SSL ROUTING: SECURED
          </div>
        </div>

        <div className="login-container">
          <div ref={cardRef} className="login-card">
            <div className="login-card-inner">
              <span className="login-title-accent">Secure Portal</span>
              <h1 className="login-title">
                SHIPYARD
              </h1>
              <p className="login-subtitle">
                Authenticate using your Git or Google profiles to access your control panel.
              </p>

              {error && (
                <div className="login-error-banner">
                  <div className="error-header">
                    <span className="error-dot" />
                    <span className="error-title">SECURITY ALERT</span>
                  </div>
                  <div className="error-message">
                    {error}
                  </div>
                </div>
              )}

              {/* Google Authentication Button */}
              <div className="login-btn-wrapper magnetic">
                <button onClick={handleGoogleLogin} className="login-btn">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M12.0003 4.75C13.7703 4.75 15.3553 5.36 16.6053 6.549L20.0303 3.125C17.9503 1.19 15.2353 0 12.0003 0C7.31028 0 3.25528 2.69 1.28027 6.609L5.27027 9.704C6.21527 6.86 8.87028 4.75 12.0003 4.75Z"
                      fill="#EA4335"
                    />
                    <path
                      d="M23.49 12.275C23.49 11.49 23.415 10.73 23.3 10H12V14.51H18.47C18.18 15.99 17.34 17.25 16.08 18.1L19.945 21.1C22.2 19.01 23.49 15.92 23.49 12.275Z"
                      fill="#4285F4"
                    />
                    <path
                      d="M5.26498 14.2949C5.02498 13.5699 4.88501 12.7999 4.88501 11.9999C4.88501 11.1999 5.01998 10.4299 5.26498 9.7049L1.275 6.6099C0.46 8.2299 0 10.0599 0 11.9999C0 13.9399 0.46 15.7699 1.28 17.3899L5.26498 14.2949Z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12.0004 24.0001C15.2404 24.0001 17.9654 22.935 19.9454 21.095L16.0804 18.095C15.0054 18.82 13.6204 19.245 12.0004 19.245C8.87037 19.245 6.21537 17.135 5.26538 14.29L1.27539 17.385C3.25539 21.305 7.31037 24.0001 12.0004 24.0001Z"
                      fill="#34A853"
                    />
                  </svg>
                  Continue with Google
                </button>
              </div>

              {/* GitHub Authentication Button */}
              <div className="login-btn-wrapper magnetic">
                <button onClick={handleGithubLogin} className="login-btn">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 2C6.475 2 2 6.475 2 12C2 16.42 4.8625 20.1625 8.8375 21.4875C9.3375 21.575 9.525 21.275 9.525 21.0125C9.525 20.775 9.5125 19.9875 9.5125 19.15C6.725 19.75 6.1375 17.8 6.1375 17.8C5.6875 16.65 5.0375 16.3375 5.0375 16.3375C4.1375 15.725 5.1 15.7375 5.1 15.7375C6.1 15.8125 6.625 16.7625 6.625 16.7625C7.5125 18.2875 8.95 17.85 9.5375 17.5875C9.625 16.925 9.8875 16.4875 10.1875 16.2375C7.9625 15.9875 5.625 15.125 5.625 11.4625C5.625 10.425 6 9.5625 6.6125 8.8875C6.5125 8.6375 6.1875 7.6625 6.7 6.3625C6.7 6.3625 7.5125 6.1 9.5 7.45C10.275 7.2375 11.1125 7.125 11.95 7.125C12.7875 7.125 13.625 7.2375 14.4 7.45C16.3875 6.1 17.2 6.3625 17.2 6.3625C17.7125 7.6625 17.3875 8.6375 17.2875 8.8875C17.9 9.5625 18.275 10.4125 18.275 11.4625C18.275 15.1375 15.9375 15.9875 13.7 16.2375C14.075 16.5625 14.4125 17.2 14.4125 18.1625C14.4125 19.5375 14.4 20.65 14.4 21.0125C14.4 21.2875 14.5875 21.6 15.0875 21.4875C19.0875 20.15 22 16.4125 22 12C22 6.475 17.525 2 12 2Z"
                    />
                  </svg>
                  Continue with GitHub
                </button>
              </div>

              <div className="login-footer-text">
                POWERED BY <span>SHIPYARD CLOUD DEPLOY ENGINE</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LoginLoader>
  );
}
