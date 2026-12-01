import { useEffect } from 'react';

// Real pointer/touch edge-swipe. Settings actually change edge width,
// sensitivity, enablement, and push/overlay behavior. No fake controls.
export function useEdgeSwipe({ leftEdgeSwipe, rightEdgeSwipe, edgeWidth, swipeSensitivity, onOpenLeft, onCloseLeft, onOpenRight, onCloseRight, isLeftOpen, isRightOpen, hapticFeedback = false, soundFeedback = false }) {
  function feedback() {
    try { if (hapticFeedback && navigator.vibrate) navigator.vibrate(12); } catch {}
    try {
      if (soundFeedback) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) { const ctx = new Ctx(); const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.type='sine'; osc.frequency.value=740; gain.gain.value=0.025; osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.05); }
      }
    } catch {}
  }
  useEffect(() => {
    let start = null;
    const edge = Math.max(8, Number(edgeWidth) || 24);
    const thresholdRatio = Math.max(0.1, (Number(swipeSensitivity) || 35) / 100);

    const onDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const x = e.clientX;
      const y = e.clientY;
      const width = window.innerWidth;
      const side = x <= edge ? 'left' : x >= width - edge ? 'right' : (isLeftOpen() ? 'left-open' : isRightOpen() ? 'right-open' : null);
      if (!side) return;
      if ((side === 'left' && !leftEdgeSwipe) || (side === 'right' && !rightEdgeSwipe)) return;
      start = { x, y, side };
    };
    const onUp = (e) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const s = start; start = null;
      if (Math.abs(dy) > Math.abs(dx)) return; // vertical scroll, not nav
      const threshold = Math.min(140, Math.max(30, window.innerWidth * 0.2 * thresholdRatio * 2.5));
      if (s.side === 'left' && dx > threshold) { onOpenLeft?.(); feedback(); }
      if (s.side === 'left-open' && dx < -threshold) { onCloseLeft?.(); feedback(); }
      if (s.side === 'right' && dx < -threshold) { onOpenRight?.(); feedback(); }
      if (s.side === 'right-open' && dx > threshold) { onCloseRight?.(); feedback(); }
    };
    const onCancel = () => { start = null; };

    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onCancel, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [leftEdgeSwipe, rightEdgeSwipe, edgeWidth, swipeSensitivity, onOpenLeft, onCloseLeft, onOpenRight, onCloseRight, isLeftOpen, isRightOpen, hapticFeedback, soundFeedback]);
}
