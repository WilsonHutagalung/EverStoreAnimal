"use client";

import { useEffect, useRef, useState } from "react";

interface Segment {
  x: number;
  y: number;
  angle: number;
}

const SEGMENT_COUNT = 70;
const SEGMENT_SPACING = 6.2;

function getSegmentRadius(index: number, scale: number): number {
  const t = index / (SEGMENT_COUNT - 1);
  if (t < 0.08) {
    return (7.5 + (t / 0.08) * 3.5) * scale;
  }
  if (t < 0.45) {
    return (11 + Math.sin(((t - 0.08) / 0.37) * Math.PI * 0.5) * 2.5) * scale;
  }
  return Math.max(2.5, 13.5 * Math.pow(1 - (t - 0.45) / 0.55, 0.85) * scale);
}

export function AmbientSnake() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Initialize segments along the lower area
    const startX = width * 0.15;
    const startY = height * 0.82;
    const segments: Segment[] = Array.from({ length: SEGMENT_COUNT }, (_, i) => ({
      x: startX - i * SEGMENT_SPACING,
      y: startY,
      angle: 0,
    }));

    const pointer = { x: startX + 200, y: startY, active: false, lastMove: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.lastMove = performance.now();
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let rafId = 0;
    let headAngle = 0;
    let time = 0;

    const drawFrame = (now: number) => {
      time += 0.016;
      const idle = now - pointer.lastMove > 3500;

      // Autonomous smooth roaming target along the lower half
      const autoX = width * 0.5 + Math.cos(time * 0.27) * width * 0.36;
      const autoY =
        height * 0.78 + Math.sin(time * 0.54) * Math.min(110, height * 0.13);

      const targetX = !idle && pointer.active ? pointer.x : autoX;
      const targetY = !idle && pointer.active ? pointer.y : autoY;

      const head = segments[0];
      const dx = targetX - head.x;
      const dy = targetY - head.y;
      const dist = Math.hypot(dx, dy);

      const desiredAngle = Math.atan2(dy, dx);
      let diff = desiredAngle - headAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      // Smooth serpentine steering without spinning/overshooting near target
      const isClose = !idle && pointer.active && dist < 85;
      const maxTurn = 0.055;
      const turnStep = isClose
        ? Math.sin(time * 2.2) * 0.008
        : Math.max(-maxTurn, Math.min(maxTurn, diff * 0.04));
      const slither = isClose ? 0 : Math.sin(time * 3.8) * 0.018;
      headAngle += turnStep + slither;

      // Gently cruise and slow down smoothly when arriving near the cursor
      const speed = isClose
        ? Math.max(0.35, (dist / 85) * 1.15)
        : Math.min(1.85, 1.05 + dist * 0.0018);

      head.x += Math.cos(headAngle) * speed;
      head.y += Math.sin(headAngle) * speed;

      // Softly steer back inside viewport edges
      const margin = 48;
      if (head.x < margin) headAngle += 0.03;
      if (head.x > width - margin) headAngle += 0.03;
      if (head.y < margin) headAngle += 0.03;
      if (head.y > height - margin) headAngle += 0.03;

      head.angle = headAngle;

      // Follow-the-leader inverse kinematics
      for (let i = 1; i < SEGMENT_COUNT; i++) {
        const prev = segments[i - 1];
        const curr = segments[i];
        const sx = prev.x - curr.x;
        const sy = prev.y - curr.y;
        const ang = Math.atan2(sy, sx);
        curr.angle = ang;
        curr.x = prev.x - Math.cos(ang) * SEGMENT_SPACING;
        curr.y = prev.y - Math.sin(ang) * SEGMENT_SPACING;
      }

      ctx.clearRect(0, 0, width, height);

      // Scale lebih kecil di mobile
      const scale = width < 640 ? 0.55 : 1;

      // Subtle grounded drop shadow
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = "#18201B";
      for (let i = SEGMENT_COUNT - 1; i >= 0; i--) {
        const s = segments[i];
        const r = getSegmentRadius(i, scale);
        ctx.beginPath();
        ctx.ellipse(s.x + 2, s.y + 6, r * 1.05, r * 0.82, s.angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Body segments drawn tail -> head for natural scale overlap
      for (let i = SEGMENT_COUNT - 1; i >= 1; i--) {
        const s = segments[i];
        const r = getSegmentRadius(i, scale);

        // Ball Python base coloration: deep espresso-brown dorsal, warm amber-gold sides
        const patternWave = Math.sin(i * 0.62);
        const isBlotch = patternWave > 0.12 && i < SEGMENT_COUNT - 3;

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);

        // Cylindrical lighting gradient across body width
        const grad = ctx.createLinearGradient(0, -r, 0, r);
        grad.addColorStop(0, isBlotch ? "#B88A4C" : "#3E2C1E");
        grad.addColorStop(0.32, isBlotch ? "#D9B273" : "#2B1E14");
        grad.addColorStop(0.68, isBlotch ? "#C99A57" : "#3A281A");
        grad.addColorStop(1, "#EDE1C8"); // creamy ventral belly hint

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.28, r, 0, 0, Math.PI * 2);
        ctx.fill();

        // Alien-head dark spot inside golden blotches
        if (isBlotch && i % 3 === 0) {
          ctx.fillStyle = "rgba(43, 30, 20, 0.72)";
          ctx.beginPath();
          ctx.ellipse(0, r * 0.42, r * 0.32, r * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.42, r * 0.32, r * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle dorsal scale specular ridge
        ctx.strokeStyle = "rgba(255, 240, 210, 0.16)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.85, -Math.PI * 0.35, Math.PI * 0.35);
        ctx.stroke();

        ctx.restore();
      }

      // Draw head + flickering forked tongue
      ctx.save();
      ctx.translate(head.x, head.y);
      ctx.rotate(head.angle);
      ctx.scale(scale, scale);

      // Flickering tongue occasionally
      const tongueCycle = Math.sin(time * 1.8);
      if (tongueCycle > 0.92) {
        const ext = 8 + Math.sin(time * 28) * 5;
        ctx.strokeStyle = "#8C2D2D";
        ctx.lineWidth = 1.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(12 + ext, 0);
        ctx.lineTo(12 + ext + 4, -3);
        ctx.moveTo(12 + ext, 0);
        ctx.lineTo(12 + ext + 4, 3);
        ctx.stroke();
      }

      // Classic rounded Ball Python head shape
      const headGrad = ctx.createRadialGradient(2, -2, 2, 0, 0, 14);
      headGrad.addColorStop(0, "#4A3524");
      headGrad.addColorStop(0.6, "#2E2016");
      headGrad.addColorStop(1, "#1B130D");
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.quadraticCurveTo(4, -10.5, 13.5, -3.8);
      ctx.quadraticCurveTo(16, 0, 13.5, 3.8);
      ctx.quadraticCurveTo(4, 10.5, -10, 8);
      ctx.quadraticCurveTo(-13, 0, -10, -8);
      ctx.closePath();
      ctx.fill();

      // Golden eye-stripes (signature Ball Python marking)
      ctx.strokeStyle = "#C89B5B";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -7.2);
      ctx.quadraticCurveTo(3, -7.8, 10, -3.2);
      ctx.moveTo(-6, 7.2);
      ctx.quadraticCurveTo(3, 7.8, 10, 3.2);
      ctx.stroke();

      // Glossy dark eyes
      for (const side of [-1, 1]) {
        ctx.fillStyle = "#120D0A";
        ctx.beginPath();
        ctx.ellipse(4.5, side * 5.6, 2.3, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.beginPath();
        ctx.arc(5.1, side * 5.3, 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [enabled]);

  return (
    <>
      {enabled && (
        <canvas
          ref={canvasRef}
          className="pointer-events-none fixed inset-0 z-20"
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={() => setEnabled((v) => !v)}
        className="fixed bottom-4 left-4 z-30 rounded-full border border-ink/15 bg-paper/90 px-3 py-1.5 text-[11px] font-medium text-ink-muted shadow-sm backdrop-blur-sm hover:border-moss hover:text-moss transition-colors"
      >
        {enabled ? "Sembunyikan ular" : "Tampilkan ular"}
      </button>
    </>
  );
}
