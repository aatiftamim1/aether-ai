import { useEffect, useRef } from 'react';

// Ambient magical dust on a real canvas; uses active theme accent. Decorative only: no input
// interception, disabled entirely for reduced-motion users.
export default function Particles({ count = 60, opacity = 0.15 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) || document.documentElement.getAttribute('data-reduced-motion') === 'true' || document.documentElement.classList.contains('reduce-motion')) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let frame = 0;
    let motes = [];

    const seed = () => Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.6 + Math.random() * 1.5,
      speed: 0.08 + Math.random() * 0.22,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.65,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      motes = seed();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const mote of motes) {
        mote.y -= mote.speed;
        mote.x += Math.sin(mote.y * 0.006 + mote.phase) * 0.09;
        if (mote.y < -4) { mote.y = height + 4; mote.x = Math.random() * width; }
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--glow-color').trim() || getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#D4AF37';
        ctx.globalAlpha = mote.alpha;
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [count]);

  return <canvas ref={canvasRef} className="particles-canvas" style={{ opacity }} aria-hidden="true" />;
}
