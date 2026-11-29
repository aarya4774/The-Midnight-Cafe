import { useRef, useState } from 'react';

interface TouchControlsProps {
  visible: boolean;
  alwaysShow?: boolean;
  onVectorChange: (vx: number, vy: number) => void;
  onInteract: () => void;
  interactLabel: string | null;
}

export function TouchControls({
  visible,
  alwaysShow = false,
  onVectorChange,
  onInteract,
  interactLabel,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activePointer = useRef<number | null>(null);

  if (!visible) return null;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 14;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onVectorChange(dx / maxR, dy / maxR);
  };

  const reset = () => {
    activePointer.current = null;
    setKnob({ x: 0, y: 0 });
    onVectorChange(0, 0);
  };

  return (
    <div
      className={`pointer-events-none fixed bottom-24 left-4 right-4 z-20 flex items-end justify-between ${
        alwaysShow ? '' : 'sm:hidden'
      }`}
    >
      <div
        ref={padRef}
        onPointerDown={(e) => {
          activePointer.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointer.current === e.pointerId) {
            updateFromClient(e.clientX, e.clientY);
          }
        }}
        onPointerUp={reset}
        onPointerCancel={reset}
        className="pointer-events-auto relative w-24 h-24 rounded-full bg-[#1a100c]/75 border-2 border-[#754a36]/80 backdrop-blur-sm touch-none flex items-center justify-center"
      >
        <div
          className="w-10 h-10 rounded-full bg-[#c86d3b] border-2 border-[#f2a65a] shadow-md transition-transform duration-75"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {interactLabel && (
        <button
          type="button"
          onClick={onInteract}
          className="pointer-events-auto cafe-btn-primary rounded-full px-4 py-3 text-xs font-pixel shadow-xl"
        >
          {interactLabel}
        </button>
      )}
    </div>
  );
}
