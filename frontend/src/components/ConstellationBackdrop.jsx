import { useEffect, useRef } from "react";

/**
 * Renders a subtle, low-contrast animated constellation mesh behind the floating
 * split-card matching the warm editorial reference aesthetic.
 */
export default function ConstellationBackdrop({ theme }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let animId = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const DOT_COUNT = 38;
    const LINK_DIST = 190;
    const dots = [];

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function initDots() {
      dots.length = 0;
      for (let i = 0; i < DOT_COUNT; i++) {
        dots.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: 1.5 + Math.random() * 1.4
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      const isDark = theme === "dark";
      const lineRGB = isDark ? "201, 169, 98" : "130, 120, 102";
      const dotColor = isDark ? "rgba(201, 169, 98, 0.36)" : "rgba(110, 100, 84, 0.34)";

      for (let i = 0; i < dots.length; i++) {
        const a = dots[i];
        if (!prefersReduced) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < -20) a.x = width + 20;
          if (a.x > width + 20) a.x = -20;
          if (a.y < -20) a.y = height + 20;
          if (a.y > height + 20) a.y = -20;
        }

        for (let j = i + 1; j < dots.length; j++) {
          const b = dots[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < LINK_DIST) {
            const alpha = (1 - dist / LINK_DIST) * (isDark ? 0.16 : 0.14);
            ctx.strokeStyle = `rgba(${lineRGB}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      ctx.fillStyle = dotColor;
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        animId = window.requestAnimationFrame(draw);
      }
    }

    resize();
    initDots();
    draw();

    const onResize = () => {
      resize();
      if (prefersReduced) draw();
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className="constellation-canvas" aria-hidden="true" />;
}
