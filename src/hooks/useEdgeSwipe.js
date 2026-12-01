import { useEffect } from 'react';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Real pointer/touch edge-swipe with real-time translateX. Settings actually
// change edge width, sensitivity, enablement, push/overlay, haptic + sound.
export function useEdgeSwipe({ leftEdgeSwipe, rightEdgeSwipe, edgeWidth, swipeSensitivity, onOpenLeft, onCloseLeft, onOpenRight, onCloseRight, isLeftOpen, isRightOpen, hapticFeedback = false, soundFeedback = false }) {
  useEffect(() => {
    let start = null;
    const root = document.documentElement;
    const edge = Math.max(8, Number(edgeWidth) || 24);
    const thresholdRatio = Math.max(0.1, (Number(swipeSensitivity) || 35) / 100);
    const LEFT_W = 260;
    const RIGHT_W = 320;

    function clearDrag() {
      root.style.removeProperty('--edge-drag-x');
      root.removeAttribute('data-dragging');
      root.removeAttribute('data-drag-side');
    }
    function feedback() {
      try { if (hapticFeedback && navigator.vibrate) navigator.vibrate(12); } catch {}
      try {
        if (soundFeedback) {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (Ctx) {
            const ctx = new Ctx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine'; osc.frequency.value = 740; gain.gain.value = 0.025;
            osc.connect(gain); gain.connect(ctx.destination);
            osc.start(); osc.stop(ctx.currentTime + 0.05);
            osc.onended = () => { try { ctx.close(); } catch {} };
          }
        }
      } catch {}
    }

    const onDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const x = e.clientX; const y = e.clientY; const width = window.innerWidth;
      const side = x <= edge ? 'left' : x >= width - edge ? 'right' : (isLeftOpen() ? 'left-open' : isRightOpen() ? 'right-open' : null);
      if (!side) return;
      if ((side.startsWith('left') && !leftEdgeSwipe) || (side.startsWith('right') && !rightEdgeSwipe)) return;
      start = { x, y, side };
      root.setAttribute('data-dragging', 'true');
      root.setAttribute('data-drag-side', side);
      root.style.setProperty('--edge-drag-x', side.startsWith('left') ? (side === 'left-open' ? `${LEFT_W}px` : '0px') : (side === 'right-open' ? '0px' : `0px`));
    };

    const onMove = (e) => {
      if (!start) return;
      const dx = e.clientX - start.x; const dy = e.clientY - start.y;
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) { clearDrag(); start = null; return; }
      let shift = 0;
      if (start.side === 'left') shift = clamp(dx, 0, LEFT_W);
      else if (start.side === 'left-open') shift = clamp(LEFT_W + dx, 0, LEFT_W);
      else if (start.side === 'right') shift = -clamp(-dx, 0, RIGHT_W);
      else if (start.side === 'right-open') shift = -clamp(RIGHT_W - dx, 0, RIGHT_W);
      root.style.setProperty('--edge-drag-x', `${shift}px`);
    };

    const onUp = (e) => {
      if (!start) return;
      const dx = e.clientX - start.x; const dy = e.clientY - start.y; const s = start;
      clearDrag(); start = null;
      if (Math.abs(dy) > Math.abs(dx)) return;
      const threshold = Math.min(140, Math.max(30, window.innerWidth * 0.2 * thresholdRatio * 2.5));
      if (s.side === 'left' && dx > threshold) { onOpenLeft?.(); feedback(); }
      if (s.side === 'left-open' && dx < -threshold) { onCloseLeft?.(); feedback(); }
      if (s.side === 'right' && dx < -threshold) { onOpenRight?.(); feedback(); }
      if (s.side === 'right-open' && dx > threshold) { onCloseRight?.(); feedback(); }
    };
    const onCancel = () => { clearDrag(); start = null; };

    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onCancel, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      clearDrag();
    };
  }, [leftEdgeSwipe, rightEdgeSwipe, edgeWidth, swipeSensitivity, onOpenLeft, onCloseLeft, onOpenRight, onCloseRight, isLeftOpen, isRightOpen, hapticFeedback, soundFeedback]);
}
