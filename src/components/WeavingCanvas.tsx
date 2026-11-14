import React, { useEffect, useRef } from 'react';

interface WeavingCanvasProps {
  className?: string;
}

export const WeavingCanvas: React.FC<WeavingCanvasProps> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mousePos = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Check reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const prefersReducedMotion = mediaQuery.matches;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || 800);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 600);
    let time = 0;

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.parentElement.clientWidth;
      height = canvas.parentElement.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mousePos.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const handleMouseLeave = () => {
      mousePos.current.active = false;
    };

    const parent = canvas.parentElement;
    if (parent) {
      parent.addEventListener('mousemove', handleMouseMove);
      parent.addEventListener('mouseleave', handleMouseLeave);
    }

    // Define weaving threads (Warp & Weft)
    const threadCountX = 14;
    const threadCountY = 9;

    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    const render = () => {
      if (!isVisible) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      time += prefersReducedMotion ? 0.002 : 0.012;

      // Draw subtle background radial glow at cursor or center
      const focalX = mousePos.current.active ? mousePos.current.x : width * 0.7;
      const focalY = mousePos.current.active ? mousePos.current.y : height * 0.5;

      const radial = ctx.createRadialGradient(focalX, focalY, 20, focalX, focalY, 320);
      radial.addColorStop(0, 'rgba(0, 209, 178, 0.08)');
      radial.addColorStop(0.5, 'rgba(0, 209, 178, 0.02)');
      radial.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);

      // Draw Horizontal Weft Threads
      for (let i = 0; i < threadCountY; i++) {
        const baseY = (height / (threadCountY + 1)) * (i + 1);
        const waveFreq = 0.003 + (i % 3) * 0.001;
        const waveAmp = 14 + (i % 4) * 4;
        const speed = time * (1 + (i % 2) * 0.4);

        ctx.beginPath();
        for (let x = 0; x <= width; x += 15) {
          let y = baseY + Math.sin(x * waveFreq + speed + i) * waveAmp;

          // Mouse deflection
          if (mousePos.current.active) {
            const dx = x - mousePos.current.x;
            const dy = y - mousePos.current.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 180) {
              const force = (1 - dist / 180) * 22;
              y += dy > 0 ? force : -force;
            }
          }

          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        // Color variation: UpLoom turquoise and soft silver
        const isAccent = i % 2 === 0;
        const alpha = isAccent ? 0.35 : 0.18;
        ctx.strokeStyle = isAccent ? `rgba(0, 209, 178, ${alpha})` : `rgba(148, 163, 184, ${alpha})`;
        ctx.lineWidth = isAccent ? 1.5 : 1;
        ctx.stroke();
      }

      // Draw Vertical Warp Threads
      for (let j = 0; j < threadCountX; j++) {
        const baseX = (width / (threadCountX + 1)) * (j + 1);
        const waveFreq = 0.004 + (j % 3) * 0.001;
        const waveAmp = 16 + (j % 4) * 3;
        const speed = time * 0.8 + j * 0.5;

        ctx.beginPath();
        for (let y = 0; y <= height; y += 15) {
          let x = baseX + Math.cos(y * waveFreq + speed) * waveAmp;

          // Mouse deflection
          if (mousePos.current.active) {
            const dx = x - mousePos.current.x;
            const dy = y - mousePos.current.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 180) {
              const force = (1 - dist / 180) * 22;
              x += dx > 0 ? force : -force;
            }
          }

          if (y === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        const isAccent = j % 3 === 1;
        const alpha = isAccent ? 0.3 : 0.15;
        ctx.strokeStyle = isAccent ? `rgba(0, 209, 178, ${alpha})` : `rgba(148, 163, 184, ${alpha})`;
        ctx.lineWidth = isAccent ? 1.5 : 1;
        ctx.stroke();
      }

      // Draw Weaving Intersections / Pulse Nodes
      const sampleCols = [2, 5, 8, 11];
      const sampleRows = [2, 4, 6];

      for (const r of sampleRows) {
        for (const c of sampleCols) {
          const nx = (width / (threadCountX + 1)) * (c + 1);
          const ny = (height / (threadCountY + 1)) * (r + 1);
          const pulse = (Math.sin(time * 2 + r * 1.5 + c) + 1) / 2;

          ctx.beginPath();
          ctx.arc(nx, ny, 2.5 + pulse * 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(0, 209, 178, ${0.4 + pulse * 0.5})`;
          ctx.fill();

          if (pulse > 0.6) {
            ctx.beginPath();
            ctx.arc(nx, ny, 6 + pulse * 6, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(0, 209, 178, ${(1 - pulse) * 0.4})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      if (parent) {
        parent.removeEventListener('mousemove', handleMouseMove);
        parent.removeEventListener('mouseleave', handleMouseLeave);
      }
      observer.disconnect();
    };
  }, []);

  return (
    <div className={`relative w-full h-full pointer-events-none select-none overflow-hidden max-w-full ${className}`}>
      <canvas
        ref={canvasRef}
        className="w-full h-full block max-w-full"
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
};
