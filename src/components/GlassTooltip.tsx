import React from 'react';

interface TooltipData {
  x: number;
  y: number;
  title: string;
  content: string;
  visible: boolean;
}

export const GlassTooltip: React.FC<{ tooltip: TooltipData }> = ({ tooltip }) => {
  if (!tooltip.visible) return null;

  return (
    <div
      className="glass-tooltip fixed"
      style={{
        left: tooltip.x + 15,
        top: tooltip.y - 10,
        opacity: tooltip.visible ? 1 : 0,
        transition: 'opacity 0.15s ease',
        pointerEvents: 'none',
        zIndex: 10000,
      }}
    >
      <div className="font-semibold text-white mb-1 text-[13px]">{tooltip.title}</div>
      <div className="text-slate-400 text-[12px] leading-relaxed whitespace-pre-line">{tooltip.content}</div>
    </div>
  );
};

export function useTooltip() {
  const [tooltip, setTooltip] = React.useState<TooltipData>({ x: 0, y: 0, title: '', content: '', visible: false });

  const show = React.useCallback((e: React.MouseEvent, title: string, content: string) => {
    setTooltip({ x: e.clientX, y: e.clientY, title, content, visible: true });
  }, []);

  const hide = React.useCallback(() => {
    setTooltip(prev => ({ ...prev, visible: false }));
  }, []);

  const move = React.useCallback((e: React.MouseEvent) => {
    setTooltip(prev => ({ ...prev, x: e.clientX, y: e.clientY }));
  }, []);

  return { tooltip, show, hide, move };
}
