import { useState } from 'react';
import { loadAppearance, persistAppearance } from '../services/appearanceService.js';

function Toggle({ label, on, onChange }) { return <label className="switch-row"><span>{label}</span><button type="button" className={`switch ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => onChange(!on)} /></label>; }

export default function NavigationGestures() {
  const [a, setA] = useState(loadAppearance);
  const update = (patch) => setA(persistAppearance({ ...a, ...patch }));
  return (
    <div className="navigation-gestures">
      <h3>Navigation &amp; gestures</h3>
      <p className="muted">These settings actually affect edge-swipe behavior.</p>
      <Toggle label="Left edge push-to-open sidebar" on={a.leftEdgeSwipe} onChange={(v) => update({ leftEdgeSwipe: v })} />
      <Toggle label="Right edge push-to-open panel" on={a.rightEdgeSwipe} onChange={(v) => update({ rightEdgeSwipe: v })} />
      <Toggle label="Push mode (vs overlay)" on={a.pushVsOverlay === 'push'} onChange={(v) => update({ pushVsOverlay: v ? 'push' : 'overlay', pushMode: v })} />
      <Toggle label="Haptic feedback where supported" on={a.hapticFeedback} onChange={(v) => update({ hapticFeedback: v })} />
      <Toggle label="Sound feedback where supported" on={a.soundFeedback} onChange={(v) => update({ soundFeedback: v })} />
      <label className="field">Edge trigger width <input type="range" min="8" max="80" value={a.edgeWidth} onChange={(e) => update({ edgeWidth: Number(e.target.value) })} /><span className="muted">{a.edgeWidth}px</span></label>
      <label className="field">Swipe sensitivity <input type="range" min="10" max="100" value={a.swipeSensitivity} onChange={(e) => update({ swipeSensitivity: Number(e.target.value) })} /><span className="muted">{a.swipeSensitivity}%</span></label>
    </div>
  );
}
