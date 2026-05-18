import React, { useRef, useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Info } from 'lucide-react';
import gsap from 'gsap';
import type { KPI } from '@/types';

interface Props {
  kpi: KPI;
  index: number;
  onHover: (e: React.MouseEvent, kpi: KPI) => void;
  onLeave: () => void;
  onMove: (e: React.MouseEvent) => void;
}

export const KPICard: React.FC<Props> = ({ kpi, index, onHover, onLeave, onMove }) => {
  const valRef = useRef<HTMLSpanElement>(null);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    if (!valRef.current) return;
    const isNum = typeof kpi.value === 'number';
    const target = isNum ? (kpi.value as number) : parseFloat(String(kpi.value));
    const obj = { val: 0 };
    gsap.to(obj, {
      val: target,
      duration: 1.2,
      delay: index * 0.1,
      ease: 'power2.out',
      onUpdate: () => {
        if (!valRef.current) return;
        if (isNum) {
          valRef.current.textContent = String(Math.round(obj.val));
        } else {
          valRef.current.textContent = obj.val.toFixed(1) + (kpi.unit === '%' ? '' : '');
        }
      },
    });
  }, [kpi.value, kpi.unit, index]);

  const trendColor = kpi.trend === 'up' ? '#34d399' : kpi.trend === 'down' ? '#f87171' : '#94a3b8';
  const TrendIcon = kpi.trend === 'up' ? TrendingUp : kpi.trend === 'down' ? TrendingDown : Minus;

  return (
    <div
      className={`kpi-card ${kpi.cardClass}`}
      onMouseEnter={(e) => { setShowInfo(true); onHover(e, kpi); }}
      onMouseLeave={() => { setShowInfo(false); onLeave(); }}
      onMouseMove={onMove}
    >
      <div className="flex items-start justify-between mb-2">
        <span className="text-[11px] text-slate-400">{kpi.label}</span>
        <Info
          className="w-3 h-3 text-slate-500 transition-opacity"
          style={{ opacity: showInfo ? 1 : 0 }}
        />
      </div>
      <div className="flex items-baseline gap-1.5 mb-1">
        <span ref={valRef} className="text-2xl font-bold text-white font-mono-data">
          {typeof kpi.value === 'string' ? kpi.value : '0'}
        </span>
        <span className="text-xs text-slate-400">{kpi.unit}</span>
      </div>
      <div className="flex items-center gap-2">
        <TrendIcon className="w-3 h-3" style={{ color: trendColor }} />
        <span className="text-[11px]" style={{ color: trendColor }}>{kpi.trend === 'neutral' ? '持平' : kpi.trend === 'up' ? '上升' : '下降'}</span>
        <span className="text-[11px] text-slate-500">{kpi.subtitle}</span>
      </div>
    </div>
  );
};
