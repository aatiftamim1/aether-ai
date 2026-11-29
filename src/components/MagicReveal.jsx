import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

/**
 * MagicReveal — GSAP-powered subtle premium entrance.
 * Luxury fantasy motion: gentle rise + fade + slight scale + glow settle.
 * Honors prefers-reduced-motion (renders children untouched).
 */
export default function MagicReveal({ children, delay = 0, y = 14, scale = 0.985, className = '', ...rest }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { gsap.set(el, { clearProps: 'all' }); return; }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y, scale, filter: 'blur(6px)' },
        { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.7, ease: 'power3.out', delay }
      );
    }, el);
    return () => ctx.revert();
  }, [delay, y, scale]);

  return <div ref={ref} className={className} {...rest}>{children}</div>;
}
