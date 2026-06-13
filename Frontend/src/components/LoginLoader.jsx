import { useEffect, useState } from "react";
import "./LoginLoader.css";

export default function LoginLoader({ onComplete, children }) {
  const [expanding, setExpanding] = useState(false);
  const [isClipActive, setIsClipActive] = useState(true);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    // Ensure fonts are loaded before starting the animation to prevent layout glitch (FOUT)
    document.fonts.ready.then(() => {
      setExpanding(true);
    });
  }, []);

  useEffect(() => {
    if (!expanding) return;

    // At 650ms, remove the clipPath so the login page is fully visible
    const tClip = setTimeout(() => {
      setIsClipActive(false);
    }, 650);

    // At 700ms, mark the loader as complete
    const tComplete = setTimeout(() => {
      setIsActive(false);
      if (onComplete) {
        onComplete();
      }
    }, 700);

    return () => {
      clearTimeout(tClip);
      clearTimeout(tComplete);
    };
  }, [expanding, onComplete]);

  // When inactive, we render the children inline without any absolute overlays,
  // ensuring the login page is fully interactive and never unmounted.
  return (
    <div
      className={`login-loader-overlay ${expanding ? "expanding" : ""}`}
      style={
        !isActive
          ? {
              position: "static",
              background: "transparent",
              zIndex: "auto",
              overflow: "visible",
            }
          : {}
      }
    >
      {/* Layer 1 - Dark grid background */}
      {isActive && <div className="loader-grid-bg" />}

      {/* Layer 2 - Login page clipped to text shape */}
      <div
        className="loader-masked-content"
        style={!isActive ? { position: "static" } : {}}
      >
        {isActive && (
          <svg width="0" height="0" style={{ position: "absolute" }}>
            <defs>
              <clipPath id="shipyard-clip" clipPathUnits="userSpaceOnUse">
                <text
                  id="clip-text"
                  className={expanding ? "expanding" : ""}
                  x="50%"
                  y="50%"
                  dominantBaseline="middle"
                  textAnchor="middle"
                  style={{
                    fontFamily: "Bebas Neue, sans-serif",
                    fontSize: "clamp(80px, 18vw, 260px)",
                    letterSpacing: "0.04em",
                  }}
                >
                  SHIPYARD
                </text>
              </clipPath>
            </defs>
          </svg>
        )}

        <div
          className="login-page-inside-mask"
          style={{
            position: isActive ? "absolute" : "static",
            inset: isActive ? 0 : "auto",
            clipPath: isClipActive ? "url(#shipyard-clip)" : "none",
            WebkitClipPath: isClipActive ? "url(#shipyard-clip)" : "none",
          }}
        >
          {children}
        </div>
      </div>

      {/* Layer 3 - SHIPYARD outline text on top */}
      {isActive && (
        <div className={`loader-outline-text ${expanding ? "expanding" : ""}`}>
          SHIPYARD
        </div>
      )}
    </div>
  );
}
