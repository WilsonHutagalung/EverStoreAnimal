"use client";

import { useEffect, useRef, useState } from "react";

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
    const c2d = ctx;

    const morph = {
      base: "#A78B97",
      belly: "#F4ECDC",
      halo: "#F8EED6",
      pattern: "#ECC564",
      patternCore: "#F6DF96",
      highlight: "rgba(255, 253, 246, 0.52)",
      scaleLight: "rgba(255, 250, 238, 0.16)",
      scaleDark: "rgba(68, 46, 56, 0.14)",
      shadowEdge: "rgba(68, 48, 58, 0.38)",
      headBase: "#ECC96C",
      headWarm: "#F5DC94",
      eyeStripe: "#8B6D7A",
      snout: "#F4DCB0",
    };

    const routes = [
      { p0: [-0.22, 0.44], p1: [0.22, 0.14], p2: [0.74, 0.84], p3: [1.22, 0.46], amp: 33, waves: 3.6 },
      { p0: [1.22, 0.32], p1: [0.76, 0.12], p2: [0.26, 0.86], p3: [-0.22, 0.62], amp: 35, waves: 3.5 },
      { p0: [-0.20, 0.78], p1: [0.28, 0.88], p2: [0.70, 0.16], p3: [1.20, 0.30], amp: 31, waves: 3.7 },
    ];

    let w = canvas.clientWidth || 860;
    let h = canvas.clientHeight || 480;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = canvas.clientWidth || 860;
      h = canvas.clientHeight || 480;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    function cubicPt(r: typeof routes[0], u: number) {
      const inv = 1 - u, inv2 = inv * inv, u2 = u * u;
      const b0 = inv2 * inv, b1 = 3 * inv2 * u, b2 = 3 * inv * u2, b3 = u2 * u;
      const x = (b0 * r.p0[0] + b1 * r.p1[0] + b2 * r.p2[0] + b3 * r.p3[0]) * w;
      const y = (b0 * r.p0[1] + b1 * r.p1[1] + b2 * r.p2[1] + b3 * r.p3[1]) * h;
      const d0 = -3 * inv2, d1 = 3 * inv2 - 6 * inv * u, d2 = 6 * inv * u - 3 * u2, d3 = 3 * u2;
      const tx = (d0 * r.p0[0] + d1 * r.p1[0] + d2 * r.p2[0] + d3 * r.p3[0]) * w;
      const ty = (d0 * r.p0[1] + d1 * r.p1[1] + d2 * r.p2[1] + d3 * r.p3[1]) * h;
      const len = Math.hypot(tx, ty) || 1;
      return { x, y, nx: -ty / len, ny: tx / len };
    }

    function bodyRadius(t: number, scale: number) {
      let r: number;
      if (t <= 0.45) {
        const u = t / 0.45;
        r = 1.3 + 16.2 * Math.pow(Math.sin(u * Math.PI * 0.5), 0.78);
      } else if (t <= 0.62) {
        r = 17.5;
      } else {
        const s = (t - 0.62) / 0.38;
        r = 17.5 - 8.0 * (0.5 - 0.5 * Math.cos(s * Math.PI));
      }
      return r * scale;
    }

    function traceSmoothBody(
      leftPts: { x: number; y: number }[],
      rightPts: { x: number; y: number }[],
      spine: { x: number; y: number; r: number; ang: number }[]
    ) {
      const n = leftPts.length - 1;
      const tailTx = Math.cos(spine[0].ang);
      const tailTy = Math.sin(spine[0].ang);
      const tailTipX = spine[0].x - tailTx * spine[0].r * 1.4;
      const tailTipY = spine[0].y - tailTy * spine[0].r * 1.4;

      c2d.beginPath();
      c2d.moveTo(leftPts[0].x, leftPts[0].y);
      for (let i = 1; i < n; i++) {
        c2d.quadraticCurveTo(leftPts[i].x, leftPts[i].y, (leftPts[i].x + leftPts[i + 1].x) * 0.5, (leftPts[i].y + leftPts[i + 1].y) * 0.5);
      }
      c2d.lineTo(leftPts[n].x, leftPts[n].y);
      c2d.lineTo(rightPts[n].x, rightPts[n].y);
      for (let j = n - 1; j > 0; j--) {
        c2d.quadraticCurveTo(rightPts[j].x, rightPts[j].y, (rightPts[j].x + rightPts[j - 1].x) * 0.5, (rightPts[j].y + rightPts[j - 1].y) * 0.5);
      }
      c2d.quadraticCurveTo(tailTipX, tailTipY, leftPts[0].x, leftPts[0].y);
      c2d.closePath();
    }

    function drawBananaPython(progress: number, route: typeof routes[0], timeMs: number, scale: number) {
      const ptsCount = 110;
      const bodySpan = 0.48;
      const timeSec = timeMs * 0.001;
      const spine: { x: number; y: number; r: number; ang: number; nx: number; ny: number }[] = [];

      for (let i = 0; i <= ptsCount; i++) {
        const t = i / ptsCount;
        const u = progress - (1 - t) * bodySpan;
        const c = cubicPt(route, u);
        const env = 0.28 + 0.72 * Math.sin(t * Math.PI);
        const phase = u * Math.PI * 2 * route.waves - timeSec * 1.1;
        const wave = (Math.sin(phase) + 0.14 * Math.sin(phase * 2 + 0.6)) * route.amp * env * scale;
        spine.push({ x: c.x + c.nx * wave, y: c.y + c.ny * wave, r: bodyRadius(t, scale), ang: 0, nx: 0, ny: 0 });
      }

      const leftPts: { x: number; y: number }[] = [];
      const rightPts: { x: number; y: number }[] = [];

      for (let p = 0; p < spine.length; p++) {
        const prev = spine[Math.max(0, p - 1)];
        const next = spine[Math.min(spine.length - 1, p + 1)];
        const dx = next.x - prev.x, dy = next.y - prev.y;
        const dlen = Math.hypot(dx, dy) || 1;
        const nx = -dy / dlen, ny = dx / dlen;
        spine[p].ang = Math.atan2(dy, dx);
        spine[p].nx = nx;
        spine[p].ny = ny;
        leftPts.push({ x: spine[p].x + nx * spine[p].r, y: spine[p].y + ny * spine[p].r });
        rightPts.push({ x: spine[p].x - nx * spine[p].r, y: spine[p].y - ny * spine[p].r });
      }

      // Ambient soft drop shadow
      c2d.save();
      c2d.shadowColor = "rgba(23, 28, 35, 0.16)";
      c2d.shadowBlur = 24;
      c2d.shadowOffsetX = 3;
      c2d.shadowOffsetY = 12;
      traceSmoothBody(leftPts, rightPts, spine);
      c2d.fillStyle = morph.base;
      c2d.fill();
      c2d.restore();

      // Tight contact shadow
      c2d.save();
      c2d.shadowColor = "rgba(23, 28, 35, 0.24)";
      c2d.shadowBlur = 7;
      c2d.shadowOffsetX = 1;
      c2d.shadowOffsetY = 3;
      traceSmoothBody(leftPts, rightPts, spine);
      c2d.fillStyle = morph.base;
      c2d.fill();
      c2d.restore();

      // Clipped body interior
      c2d.save();
      traceSmoothBody(leftPts, rightPts, spine);
      c2d.clip();

      c2d.fillStyle = morph.base;
      c2d.fillRect(0, 0, w, h);

      // Bands
      for (let k = 5; k < spine.length - 4; k += 6) {
        const sk = spine[k];
        const bandW = sk.r * 0.72;
        c2d.save();
        c2d.translate(sk.x, sk.y);
        c2d.rotate(sk.ang);

        c2d.fillStyle = morph.halo;
        c2d.beginPath();
        (ctx as any).roundRect(-bandW * 0.65, -sk.r * 1.25, bandW * 1.3, sk.r * 2.5, bandW * 0.45);
        c2d.fill();

        c2d.fillStyle = morph.pattern;
        c2d.beginPath();
        (ctx as any).roundRect(-bandW * 0.50, -sk.r * 1.25, bandW, sk.r * 2.5, bandW * 0.36);
        c2d.fill();

        c2d.fillStyle = morph.patternCore;
        c2d.beginPath();
        (ctx as any).roundRect(-bandW * 0.26, -sk.r * 0.85, bandW * 0.52, sk.r * 1.7, bandW * 0.22);
        c2d.fill();

        c2d.restore();
      }

      // Scale texture
      for (let sc = 4; sc < spine.length - 4; sc += 2) {
        const sp = spine[sc];
        const rowOffset = (sc % 4 === 0) ? 0.5 : 0;
        c2d.save();
        c2d.translate(sp.x, sp.y);
        c2d.rotate(sp.ang);
        for (let lat = -2; lat <= 2; lat++) {
          const ly = (lat + rowOffset * 0.45) * sp.r * 0.34;
          if (Math.abs(ly) > sp.r * 0.85) continue;
          c2d.beginPath();
          c2d.ellipse(0, ly, sp.r * 0.18, sp.r * 0.14, 0, -Math.PI * 0.45, Math.PI * 0.45);
          c2d.strokeStyle = morph.scaleLight;
          c2d.lineWidth = 0.9;
          c2d.stroke();

          c2d.beginPath();
          c2d.ellipse(0.8, ly + 0.8, sp.r * 0.18, sp.r * 0.14, 0, -Math.PI * 0.45, Math.PI * 0.45);
          c2d.strokeStyle = morph.scaleDark;
          c2d.lineWidth = 0.8;
          c2d.stroke();
        }
        c2d.restore();
      }

      // Ventral shadow
      c2d.beginPath();
      for (let v = 0; v < rightPts.length; v++) {
        const vx = rightPts[v].x - spine[v].nx * 2.2;
        const vy = rightPts[v].y - spine[v].ny * 2.2;
        if (v === 0) c2d.moveTo(vx, vy);
        else c2d.lineTo(vx, vy);
      }
      c2d.strokeStyle = morph.shadowEdge;
      c2d.lineWidth = 11;
      c2d.lineCap = "round";
      c2d.lineJoin = "round";
      c2d.stroke();

      // Belly rim
      c2d.beginPath();
      for (let b = 0; b < rightPts.length; b++) {
        const bx = rightPts[b].x + spine[b].nx * 0.6;
        const by = rightPts[b].y + spine[b].ny * 0.6;
        if (b === 0) c2d.moveTo(bx, by);
        else c2d.lineTo(bx, by);
      }
      c2d.strokeStyle = morph.belly;
      c2d.globalAlpha = 0.55;
      c2d.lineWidth = 3.2;
      c2d.lineCap = "round";
      c2d.stroke();
      c2d.globalAlpha = 1;

      // Dorsal sheen
      c2d.beginPath();
      for (let s = 4; s < spine.length - 3; s++) {
        const hx = spine[s].x + spine[s].nx * spine[s].r * 0.28;
        const hy = spine[s].y + spine[s].ny * spine[s].r * 0.28 - 1.8;
        if (s === 4) c2d.moveTo(hx, hy);
        else c2d.lineTo(hx, hy);
      }
      c2d.strokeStyle = morph.highlight;
      c2d.lineWidth = 6;
      c2d.lineCap = "round";
      c2d.lineJoin = "round";
      c2d.stroke();

      c2d.restore();

      // Head
      const head = spine[spine.length - 1];
      const headSway = Math.sin(timeSec * 2.2) * 0.03;
      c2d.save();
      c2d.translate(head.x, head.y);
      c2d.rotate(head.ang + headSway);
      c2d.scale(0.86 * scale, 0.86 * scale);

      // Tongue
      const flickCycle = timeSec % 3.1;
      let ext = 0;
      if (flickCycle < 0.12) ext = flickCycle / 0.12;
      else if (flickCycle < 0.36) ext = 1;
      else if (flickCycle < 0.48) ext = 1 - (flickCycle - 0.36) / 0.12;
      if (ext > 0.02) {
        const quiver = Math.sin(timeSec * 52) * 1.6 * ext;
        const tipX = 25 + 16 * ext;

        c2d.strokeStyle = "rgba(23, 28, 35, 0.14)";
        c2d.lineWidth = 2.0;
        c2d.lineCap = "round";
        c2d.beginPath();
        c2d.moveTo(23, 4);
        c2d.quadraticCurveTo(28, 4 + quiver * 0.5, tipX, 4 + quiver);
        c2d.stroke();

        c2d.strokeStyle = "#B04D58";
        c2d.lineWidth = 1.6;
        c2d.beginPath();
        c2d.moveTo(23, 0);
        c2d.quadraticCurveTo(28, quiver * 0.5, tipX, quiver);
        c2d.lineTo(tipX + 5 * ext, quiver - 4 * ext);
        c2d.moveTo(tipX, quiver);
        c2d.lineTo(tipX + 5 * ext, quiver + 4 * ext);
        c2d.stroke();
      }

      // Head shape
      c2d.save();
      c2d.shadowColor = "rgba(23, 28, 35, 0.25)";
      c2d.shadowBlur = 14;
      c2d.shadowOffsetY = 7;
      c2d.fillStyle = morph.headBase;
      c2d.beginPath();
      c2d.moveTo(-8, -11.5);
      c2d.bezierCurveTo(3, -18, 17, -12.5, 25.5, -6);
      c2d.quadraticCurveTo(29.8, 0, 25.5, 6);
      c2d.bezierCurveTo(17, 12.5, 3, 18, -8, 11.5);
      c2d.quadraticCurveTo(-14.5, 0, -8, -11.5);
      c2d.closePath();
      c2d.fill();
      c2d.restore();

      c2d.fillStyle = morph.headWarm;
      c2d.beginPath();
      c2d.ellipse(9, 0, 13, 7.5, 0, 0, Math.PI * 2);
      c2d.fill();

      c2d.fillStyle = morph.eyeStripe;
      c2d.beginPath();
      c2d.ellipse(8.5, -8.5, 11.8, 2.9, 0.18, 0, Math.PI * 2);
      c2d.fill();
      c2d.beginPath();
      c2d.ellipse(8.5, 8.5, 11.8, 2.9, -0.18, 0, Math.PI * 2);
      c2d.fill();

      c2d.fillStyle = morph.base;
      c2d.beginPath();
      c2d.moveTo(-6.5, -3.6);
      c2d.quadraticCurveTo(4, -5.2, 12.5, -2.1);
      c2d.quadraticCurveTo(15, 0, 12.5, 2.1);
      c2d.quadraticCurveTo(4, 5.2, -6.5, 3.6);
      c2d.quadraticCurveTo(-10, 0, -6.5, -3.6);
      c2d.fill();

      c2d.fillStyle = morph.snout;
      c2d.beginPath();
      c2d.ellipse(21.5, 0, 4.4, 3.5, 0, 0, Math.PI * 2);
      c2d.fill();

      c2d.fillStyle = morph.highlight;
      c2d.beginPath();
      c2d.ellipse(8, -2.8, 9.5, 2.1, 0, 0, Math.PI * 2);
      c2d.fill();

      c2d.fillStyle = "#141210";
      c2d.beginPath();
      c2d.arc(11.8, -7.8, 3.1, 0, Math.PI * 2);
      c2d.fill();
      c2d.beginPath();
      c2d.arc(11.8, 7.8, 3.1, 0, Math.PI * 2);
      c2d.fill();

      c2d.fillStyle = "rgba(255, 255, 255, 0.9)";
      c2d.beginPath();
      c2d.arc(12.7, -8.4, 1.1, 0, Math.PI * 2);
      c2d.fill();
      c2d.beginPath();
      c2d.arc(12.7, 7.2, 1.1, 0, Math.PI * 2);
      c2d.fill();

      c2d.fillStyle = "rgba(130, 82, 74, 0.65)";
      c2d.beginPath();
      c2d.arc(21.5, -4.9, 0.85, 0, Math.PI * 2);
      c2d.fill();
      c2d.beginPath();
      c2d.arc(21.5, 4.9, 0.85, 0, Math.PI * 2);
      c2d.fill();
      c2d.beginPath();
      c2d.arc(24.5, -3.3, 0.8, 0, Math.PI * 2);
      c2d.fill();
      c2d.beginPath();
      c2d.arc(24.5, 3.3, 0.8, 0, Math.PI * 2);
      c2d.fill();

      c2d.restore();
    }

    const cycleMs = 14800;
    const initialOffsetMs = 6800;
    let rafId = 0;

    function loop(now: number) {
      c2d.clearRect(0, 0, w, h);
      const total = now + initialOffsetMs;
      const idx = Math.floor(total / cycleMs) % routes.length;
      const localT = (total % cycleMs) / cycleMs;
      const progress = localT * 1.62;
      // Desktop lebih kecil dari original, mobile lebih kecil lagi
      const scale = w < 640 ? 0.55 : 0.78;
      if (progress <= 1.60) {
        drawBananaPython(progress, routes[idx], total, scale);
      }
      rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [enabled]);

  return (
    <>
      {enabled && (
        <canvas
          ref={canvasRef}
          className="pointer-events-none fixed inset-0 z-20 w-full h-full"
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
