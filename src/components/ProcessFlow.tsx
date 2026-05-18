import React, { useRef, useEffect, useMemo } from 'react';
import {
  FileCheck, Package, ClipboardCheck, Truck, PlaneTakeoff,
  Route, PlaneLanding, Building2, TruckIcon, CheckCircle,
  Warehouse, Ship, MapPin, ArrowRightCircle,
} from 'lucide-react';
import {
  MILESTONES, getRouteNodes, getMilestoneIndex, NODES,
} from '@/data/mockData';
import type { Order, RouteCategory, MilestoneId, RouteNode } from '@/types';

// Milestone icons
const MILESTONE_ICONS = [
  FileCheck,   // shipped
  Package,     // collection
  PlaneTakeoff,// mainline
  Route,       // transit
  Building2,   // clearance
  CheckCircle, // delivered
];

// Node icons for detail view
const NODE_ICON_POOL = [
  FileCheck, Package, ClipboardCheck, Truck, PlaneTakeoff,
  Route, PlaneLanding, Building2, TruckIcon, CheckCircle,
  Warehouse, Ship, MapPin, ArrowRightCircle,
];

interface Props {
  order?: Order;
  variant?: 'compact' | 'full';
}

// Render unified milestone progress bar (used in list view & overview)
export const MilestoneProgress: React.FC<{
  category: RouteCategory;
  currentMilestone: MilestoneId;
  status: string;
  variant?: 'compact' | 'full';
}> = ({ category, currentMilestone, status, variant = 'compact' }) => {
  const currentMsIdx = getMilestoneIndex(currentMilestone);
  const isCompleted = status === 'completed';

  return (
    <div className="flex items-center gap-1 w-full" style={{ minWidth: variant === 'full' ? 400 : 280 }}>
      {MILESTONES.map((ms, idx) => {
        const Icon = MILESTONE_ICONS[idx];
        const isDone = isCompleted || idx < currentMsIdx;
        const isCurrent = !isCompleted && idx === currentMsIdx;
        const isTransitApplicable = category !== 'dom' || (ms.id !== 'transit');
        const isRelevant = isTransitApplicable;

        if (!isRelevant) {
          return (
            <React.Fragment key={ms.id}>
              <div className="flex flex-col items-center gap-1 opacity-30">
                <div className="w-7 h-7 rounded-full border border-slate-600 bg-slate-800 flex items-center justify-center">
                  <Icon className="w-3.5 h-3.5 text-slate-600" />
                </div>
              </div>
              {idx < MILESTONES.length - 1 && (
                <div className="flex-1 h-px bg-slate-700/30 min-w-[16px]" />
              )}
            </React.Fragment>
          );
        }

        return (
          <React.Fragment key={ms.id}>
            <div className="flex flex-col items-center gap-1">
              <div
                className={`relative flex items-center justify-center rounded-full border-2 transition-all
                  ${isDone ? 'border-emerald-500 bg-emerald-500/10' : isCurrent ? 'border-sky-500 bg-sky-500/10' : 'border-slate-600 bg-slate-800'}`}
                style={{ width: variant === 'full' ? '32px' : '24px', height: variant === 'full' ? '32px' : '24px' }}
                title={ms.label}
              >
                <Icon className={variant === 'full' ? 'w-4 h-4' : 'w-3 h-3'}
                  style={{ color: isDone ? '#34d399' : isCurrent ? '#60a5fa' : '#475569' }} />
                {isCurrent && status === 'overdue' && (
                  <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                )}
              </div>
              {variant === 'full' && (
                <span className={`text-[9px] text-center whitespace-nowrap ${isDone ? 'text-emerald-400' : isCurrent ? 'text-sky-400' : 'text-slate-600'}`}>
                  {ms.label}
                </span>
              )}
            </div>
            {idx < MILESTONES.length - 1 && (
              <div className={`flex-1 h-0.5 min-w-[12px] ${isDone ? 'bg-emerald-500/50' : 'bg-slate-700/30'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// Main ProcessFlow component
export const ProcessFlow: React.FC<Props> = ({ order, variant = 'compact' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Use route-specific nodes when order is provided, else fallback to legacy NODES mapped to RouteNode shape
  const nodes = useMemo<RouteNode[]>(() => {
    if (order?.routeCategory) {
      return getRouteNodes(order.routeCategory);
    }
    // Fallback: map legacy NODES to RouteNode shape for backward compatibility
    return NODES.slice(0, 9).map((n, idx) => ({
      id: `LEGACY-${n.id}`,
      name: n.name,
      nameEn: n.nameEn,
      milestone: (['shipped','collection','collection','collection','mainline','mainline','mainline','clearance','clearance'][idx] as MilestoneId),
      aogHours: n.aogH,
      normalHours: n.normalH,
    }));
  }, [order]);

  const currentNode = order ? order.node : 5;

  // Canvas particle animation for the flow line
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) { canvas.width = rect.width; canvas.height = 20; }
    };
    resize();

    const activeIdx = order ? order.node - 1 : 4;
    let particles: { x: number; y: number; speed: number; color: string }[] = [];
    let frame: number;

    const init = () => {
      particles = [];
      const spacing = canvas.width / (nodes.length - 1);
      for (let i = 0; i < nodes.length - 1; i++) {
        const isActive = i === activeIdx;
        const isCompleted = order ? order.node > i + 1 : i < 4;
        const isOverdue = order?.status === 'overdue' && isActive;
        for (let j = 0; j < (isActive ? 5 : isCompleted ? 3 : 1); j++) {
          particles.push({
            x: i * spacing + Math.random() * spacing,
            y: 10,
            speed: isOverdue ? 0.3 : isActive ? 1.5 : isCompleted ? 1 : 0.4,
            color: isOverdue ? '#ef4444' : isActive ? '#60a5fa' : isCompleted ? '#34d399' : 'rgba(100,116,139,0.3)',
          });
        }
      }
    };
    init();

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const spacing = canvas.width / (nodes.length - 1);
      for (let i = 0; i < nodes.length - 1; i++) {
        const isActive = i === activeIdx;
        const isCompleted = order ? order.node > i + 1 : i < 4;
        const isOverdue = order?.status === 'overdue' && isActive;
        ctx.beginPath();
        ctx.moveTo(i * spacing + 16, 10);
        ctx.lineTo((i + 1) * spacing - 16, 10);
        ctx.strokeStyle = isOverdue ? 'rgba(239,68,68,0.4)' : isActive ? 'rgba(96,165,250,0.5)' : isCompleted ? 'rgba(52,211,153,0.3)' : 'rgba(100,116,139,0.1)';
        ctx.lineWidth = isActive ? 2 : 1;
        ctx.setLineDash(isActive ? [6, 4] : []);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        p.x += p.speed;
        if (p.x > canvas.width) p.x = 0;
      });
      frame = requestAnimationFrame(animate);
    };
    animate();

    const onResize = () => { resize(); init(); };
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', onResize); };
  }, [order, nodes.length]);

  return (
    <div className="glass-panel p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-white">
          {order ? `${order.routeCategoryLabel} - 全流程节点追踪` : '全流程环节监控'}
        </h3>
        <div className="flex gap-3">
          <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500" /><span className="text-[10px] text-slate-400">已完成</span></div>
          <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-sky-500" /><span className="text-[10px] text-slate-400">进行中</span></div>
          <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-rose-500" /><span className="text-[10px] text-slate-400">超时</span></div>
        </div>
      </div>

      {/* Show unified milestone bar at top for detail view */}
      {order && (
        <div className="mb-4 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
          <div className="text-[10px] text-slate-500 mb-2">统一里程碑进度</div>
          <MilestoneProgress
            category={order.routeCategory}
            currentMilestone={order.milestone}
            status={order.status}
            variant={variant}
          />
        </div>
      )}

      {/* Canvas flow line */}
      <div className="relative" style={{ height: '20px' }}>
        <canvas ref={canvasRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} />
      </div>

      {/* Node grid with metrics */}
      <div className={`grid gap-1 mt-2 ${variant === 'full' ? 'grid-cols-7 md:grid-cols-8 lg:grid-cols-9' : 'grid-cols-9'}`}>
        {nodes.map((node, idx) => {
          const Icon = NODE_ICON_POOL[idx % NODE_ICON_POOL.length];
          const isDone = currentNode > idx + 1;
          const isCurrent = currentNode === idx + 1;
          const isOverdue = isCurrent && (order?.status === 'overdue');
          const time = order?.times?.[idx];

          return (
            <div key={node.id} className="flex flex-col items-center gap-1">
              {/* Node circle */}
              <div
                className={`relative flex items-center justify-center rounded-full border-2 transition-all
                  ${isDone ? 'border-emerald-500 bg-emerald-500/10' : isOverdue ? 'border-rose-500 bg-rose-500/10' : isCurrent ? 'border-sky-500 bg-sky-500/10' : 'border-slate-600 bg-slate-800'}`}
                style={{ width: variant === 'full' ? '40px' : '32px', height: variant === 'full' ? '40px' : '32px' }}
                title={`${node.name} - ${node.nameEn}`}
              >
                <Icon className={variant === 'full' ? 'w-5 h-5' : 'w-3.5 h-3.5'}
                  style={{ color: isDone ? '#34d399' : isOverdue ? '#f87171' : isCurrent ? '#60a5fa' : '#475569' }} />
                {isOverdue && <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500" />}
              </div>

              {/* Node name */}
              <span className={`text-[9px] text-center leading-tight max-w-[70px] ${isDone ? 'text-emerald-400' : isOverdue ? 'text-rose-400' : isCurrent ? 'text-sky-400' : 'text-slate-500'}`}>
                {node.name}
              </span>

              {/* SLA info */}
              {variant === 'full' && (
                <span className="text-[8px] font-mono-data" style={{ color: '#64748b' }}>
                  SLA:{order?.urgency === 'AOG' ? node.aogHours : node.normalHours}h
                </span>
              )}

              {/* Actual time if order provided */}
              {time && (
                <span className="text-[8px] text-slate-500 font-mono-data">{time}</span>
              )}

              {/* Milestone badge */}
              {variant === 'full' && (
                <span className="text-[7px] px-1 rounded" style={{
                  background: 'rgba(255,255,255,0.05)',
                  color: '#64748b',
                }}>
                  {MILESTONES.find(m => m.id === node.milestone)?.label}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Summary */}
      {order && (
        <div className="flex items-center gap-4 mt-3 pt-3 text-[11px] text-slate-400" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <span>线路: <span className="text-sky-400 font-semibold">{order.routeCategoryLabel}</span></span>
          <span>标准时效: <span className="text-sky-400 font-mono-data font-semibold">{order.totalSlaHours}h</span></span>
          <span>已耗时: <span className="text-slate-300 font-mono-data">{order.elapsedHours}h</span></span>
          <span>剩余: <span className={`font-mono-data font-semibold ${order.totalSlaHours - order.elapsedHours > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {order.totalSlaHours - order.elapsedHours > 0 ? `${order.totalSlaHours - order.elapsedHours}h` : `超时${order.elapsedHours - order.totalSlaHours}h`}
          </span></span>
          <span className="ml-auto">{order.awb ? `AWB: ${order.awb}` : 'AWB: 待生成'} | {order.flight ? `航班: ${order.flight}` : '航班: 待定'}</span>
        </div>
      )}
    </div>
  );
};
