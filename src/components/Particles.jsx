import { useMemo } from 'react';

// Limited-area subtle crystal particles. Purely decorative, never blocks input.
export default function Particles({ count = 14 }) {
  const dots = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        top: Math.random() * 100,
        dur: 4 + Math.random() * 5,
        delay: Math.random() * 5,
        size: 2 + Math.random() * 2,
      })),
    [count]
  );
  return (
    <div className="particles" aria-hidden="true">
      {dots.map((d, i) => (
        <span
          key={i}
          className="particle"
          style={{
            left: `${d.left}%`, top: `${d.top}%`,
            width: d.size, height: d.size,
            animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
