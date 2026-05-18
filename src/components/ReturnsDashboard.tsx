import React, { useRef, useEffect, useState } from 'react';
import {
  RefreshCw, AlertTriangle, Link as LinkIcon, Clock, ChevronRight,
  Truck, ClipboardCheck, Warehouse, Package,
} from 'lucide-react';
import { RETURN_ORDERS, RETURN_NODES, RETURN_MILESTONES } from '@/data/mockData';
import type { ReturnOrder, ReturnMilestoneId } from '@/types';
import gsap from 'gsap';

// 返回件里程碑进度条
const ReturnMilestoneProgress: React.FC<{
  currentMilestone: ReturnMilestoneId;
  status: string;
}> = ({ currentMilestone, status }) => {
  const currentIdx = RETURN_MILESTONES.findIndex(m => m.id === currentMilestone);
  const isCompleted = status === 'completed';
  return (
    <div className="flex items-center gap-1">
      {RETURN_MILESTONES.map((ms, idx) => {
        const isDone = isCompleted || idx < currentIdx;
        const isCur = !isCompleted && idx === currentIdx;
        const dotClass = isDone ? 'bg-emerald-500 border-emerald-500' : isCur ? 'bg-sky-500 border-sky-500' : 'bg-slate-800 border-slate-600';
        return (
          <React.Fragment key={ms.id}>
            <div className="flex flex-col items-center gap-0.5">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${dotClass}`}>
                <span className="text-[8px] text-white font-bold">{idx + 1}</span>
              </div>
              <span className={`text-[8px] whitespace-nowrap ${isDone ? 'text-emerald-400' : isCur ? 'text-sky-400' : 'text-slate-600'}`}>{ms.label}</span>
            </div>
            {idx < RETURN_MILESTONES.length - 1 && (
              <div className={`flex-1 h-0.5 min-w-[16px] ${isDone ? 'bg-emerald-500/50' : 'bg-slate-700/30'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// 节点统计
function generateReturnNodeStats(orders: ReturnOrder[]) {
  return RETURN_NODES.map((node, idx) => {
    const relevantOrders = orders.filter(o => o.nodeActualHours[idx] !== null);
    const totalOrders = relevantOrders.length;
    const overdueOrders = relevantOrders.filter(o => o.nodeOverdue[idx]).length;
    const avgDelay = totalOrders > 0
      ? Math.round(relevantOrders.reduce((sum, o) => {
          const actual = o.nodeActualHours[idx] || 0;
          return sum + Math.max(0, actual - node.slaHours);
        }, 0) / totalOrders * 10) / 10
      : 0;
    const onTimeRate = totalOrders > 0
      ? Math.round(((totalOrders - overdueOrders) / totalOrders) * 1000) / 10
      : 0;
    return {
      nodeId: node.id,
      nodeName: node.name,
      nodeNameEn: node.nameEn,
      milestone: node.milestone,
      slaHours: node.slaHours,
      totalOrders,
      overdueOrders,
      avgDelayHours: avgDelay,
      onTimeRate,
    };
  });
}

// 主组件
export const ReturnsDashboard: React.FC<{ onSelectReturn: (id: string) => void }> = ({ onSelectReturn }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<'全部' | '未超时' | '已超时'>('全部');

  useEffect(() => {
    if (contentRef.current) {
      gsap.fromTo(contentRef.current.querySelectorAll('.rt-anim'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, ease: 'power2.out' });
    }
  }, []);

  const filtered = RETURN_ORDERS.filter(r => {
    if (filter === '未超时' && r.isOverdue) return false;
    if (filter === '已超时' && !r.isOverdue) return false;
    return true;
  });

  const statusConfig = {
    pending: { label: '待处理', color: '#64748b', bg: 'rgba(100,116,139,0.1)' },
    processing: { label: '处理中', color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
    shipped: { label: '已发运', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
    completed: { label: '已完成', color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
  };

  const returnNodeStats = generateReturnNodeStats(filtered);
  const completedCount = RETURN_ORDERS.filter(r => r.status === 'completed').length;
  const overdueCount = RETURN_ORDERS.filter(r => r.isOverdue).length;
  const boundCount = RETURN_ORDERS.filter(r => r.bindStatus === 'bound').length;
  const avgCycle = completedCount > 0
    ? Math.round(RETURN_ORDERS.filter(r => r.status === 'completed').reduce((sum, r) => sum + r.elapsedHours, 0) / completedCount)
    : 0;

  return (
    <div ref={contentRef} className="space-y-4">
      <div className="rt-anim flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">返回件链路监控</h2>
          <p className="text-sm text-slate-400 mt-1">换新+返旧闭环全流程追踪</p>
        </div>
        <div className="flex gap-1">
          {(['全部', '未超时', '已超时'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-3 py-1 rounded text-xs transition-all"
              style={{ background: filter === f ? 'rgba(139,92,246,0.15)' : 'transparent', color: filter === f ? '#a78bfa' : '#64748b', border: filter === f ? '1px solid rgba(139,92,246,0.3)' : '1px solid transparent' }}>{f}</button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="rt-anim grid grid-cols-4 gap-4">
        <div className="glass-panel p-4 flex items-center gap-4">
          <RefreshCw className="w-8 h-8 text-emerald-400" />
          <div>
            <div className="text-2xl font-bold text-white font-mono-data">{completedCount}/{RETURN_ORDERS.length}</div>
            <div className="text-xs text-slate-400">闭环完成率</div>
          </div>
        </div>
        <div className="glass-panel p-4 flex items-center gap-4">
          <AlertTriangle className="w-8 h-8 text-rose-400" />
          <div>
            <div className="text-2xl font-bold text-rose-400 font-mono-data">{overdueCount}</div>
            <div className="text-xs text-slate-400">超期未闭环</div>
          </div>
        </div>
        <div className="glass-panel p-4 flex items-center gap-4">
          <LinkIcon className="w-8 h-8 text-sky-400" />
          <div>
            <div className="text-2xl font-bold text-sky-400 font-mono-data">{boundCount}/{RETURN_ORDERS.length}</div>
            <div className="text-xs text-slate-400">新旧件绑定成功</div>
          </div>
        </div>
        <div className="glass-panel p-4 flex items-center gap-4">
          <Clock className="w-8 h-8 text-amber-400" />
          <div>
            <div className="text-2xl font-bold text-amber-400 font-mono-data">{avgCycle}h</div>
            <div className="text-xs text-slate-400">平均换新周期</div>
          </div>
        </div>
      </div>

      {/* 返回件节点统计看板 */}
      <div className="rt-anim glass-panel p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold text-white">返回件节点统计看板</h3>
            <span className="text-xs text-slate-400">6个原子节点时效监控</span>
          </div>
        </div>
        <div className="grid grid-cols-6 gap-3">
          {returnNodeStats.map((stat) => {
            const healthColor = stat.overdueOrders > 0 ? '#ef4444' : '#10b981';
            return (
              <div key={stat.nodeId} className="p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-white">{stat.nodeName}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-sm font-bold text-white font-mono-data">{stat.totalOrders}</div>
                    <div className="text-xs text-slate-500">总订单</div>
                  </div>
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-sm font-bold font-mono-data" style={{ color: healthColor }}>{stat.overdueOrders}</div>
                    <div className="text-xs text-slate-500">超时</div>
                  </div>
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-sm font-bold text-sky-400 font-mono-data">{stat.slaHours}h</div>
                    <div className="text-xs text-slate-500">SLA</div>
                  </div>
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-sm font-bold font-mono-data" style={{ color: stat.avgDelayHours > 2 ? '#ef4444' : '#10b981' }}>{stat.avgDelayHours}h</div>
                    <div className="text-xs text-slate-500">平均延迟</div>
                  </div>
                </div>
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>准时率</span>
                    <span className="font-mono-data" style={{ color: stat.onTimeRate >= 90 ? '#10b981' : '#f59e0b' }}>{stat.onTimeRate}%</span>
                  </div>
                  <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <div className="h-full rounded-full transition-all" style={{ width: `${stat.onTimeRate}%`, background: stat.onTimeRate >= 90 ? '#10b981' : stat.onTimeRate >= 75 ? '#f59e0b' : '#ef4444' }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 返回件列表 */}
      <div className="rt-anim glass-panel overflow-hidden">
        <div className="grid gap-2 px-5 py-3 items-center text-sm text-slate-500 font-semibold border-b border-white/8" style={{ gridTemplateColumns: '40px 120px 100px 100px 80px 80px 1fr 100px 80px', background: 'rgba(255,255,255,0.02)' }}>
          <span>#</span><span>RO编号</span><span>关联PO</span><span>件名</span><span>状态</span><span>当前节点</span><span>里程碑进度</span><span>新旧件绑定</span><span>操作</span>
        </div>
        <div className="max-h-[480px] overflow-y-auto scrollbar-thin">
          {filtered.map((r, idx) => {
            const sc = statusConfig[r.status];
            const currentNodeName = RETURN_NODES[r.currentNode - 1]?.name || '-';
            return (
              <div key={r.id} className="grid gap-2 px-5 py-3 items-center transition-all hover:bg-white/5 text-[12px] border-b border-white/3 cursor-pointer" style={{ gridTemplateColumns: '40px 120px 100px 100px 80px 80px 1fr 100px 80px' }} onClick={() => onSelectReturn(r.id)}>
                <span className="font-mono-data text-slate-500">{idx + 1}</span>
                <span className="font-mono-data text-violet-400 font-semibold truncate">{r.roNumber}</span>
                <span className="text-slate-400 font-mono-data truncate">{r.originalPo}</span>
                <span className="text-slate-300 truncate">{r.partName}</span>
                <span><span className="px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: sc.bg, color: sc.color }}>{sc.label}</span></span>
                <span className="text-slate-300">{currentNodeName}</span>
                <div className="min-w-0">
                  <ReturnMilestoneProgress currentMilestone={r.milestone} status={r.status} />
                </div>
                <span>
                  {r.bindStatus === 'bound' ? <span className="px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399' }}>已绑定</span> :
                   r.bindStatus === 'unbound' ? <span className="px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: 'rgba(245,158,11,0.15)', color: '#fbbf24' }}>未绑定</span> :
                   <span className="px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: 'rgba(100,116,139,0.1)', color: '#94a3b8' }}>待绑定</span>}
                </span>
                <span><button className="px-2 py-1 rounded text-xs bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-all">查看详情</button></span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// 返回件详情页
export const ReturnOrderDetail: React.FC<{ order: ReturnOrder; onBack: () => void }> = ({ order, onBack }) => {
  const rtNodeIcons = [Truck, ClipboardCheck, Warehouse, Package, Warehouse, Truck];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="flex items-center gap-1 px-3 py-1.5 rounded text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-all">
          <ChevronRight className="w-3 h-3 rotate-180" /> 返回
        </button>
        <h2 className="text-lg font-bold text-white">返回件详情</h2>
        <span className="font-mono-data text-violet-400 font-semibold">{order.roNumber}</span>
      </div>

      <div className="grid grid-cols-5 gap-3">
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">关联PO</div><div className="text-sm text-white font-mono-data">{order.originalPo}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">件号</div><div className="text-sm text-white font-mono-data">{order.partNo}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">件名</div><div className="text-sm text-white">{order.partName}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">新件序列号</div><div className="text-sm text-sky-400 font-mono-data">{order.newItemSn}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">旧件序列号</div><div className="text-sm text-sky-400 font-mono-data">{order.oldItemSn || '-'}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">绑定状态</div>
          <div className="text-sm">
            {order.bindStatus === 'bound' ? <span className="px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399' }}>已绑定</span> :
             order.bindStatus === 'unbound' ? <span className="px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: 'rgba(245,158,11,0.15)', color: '#fbbf24' }}>未绑定</span> :
             <span className="px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: 'rgba(100,116,139,0.1)', color: '#94a3b8' }}>待绑定</span>}
          </div>
        </div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">ETD</div><div className="text-sm text-white">{order.etd}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">时效</div>
          <div className="text-sm font-mono-data">
            <span className={order.elapsedHours > order.totalSlaHours ? 'text-rose-400' : 'text-emerald-400'}>{order.elapsedHours}h</span>
            <span className="text-slate-400"> / {order.totalSlaHours}h</span>
          </div>
        </div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">当前里程碑</div><div className="text-sm text-sky-400 font-semibold">{RETURN_MILESTONES.find(m => m.id === order.milestone)?.label}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">超期状态</div>
          <div className="text-sm">
            {order.isOverdue ? <span className="px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171' }}>已超期 {Math.abs(order.daysRemaining)}天</span> :
             <span className="px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399' }}>剩余 {order.daysRemaining}天</span>}
          </div>
        </div>
      </div>

      {/* 3个统一里程碑进度 */}
      <div className="glass-panel p-4">
        <h3 className="text-sm font-bold text-white mb-3">统一里程碑进度</h3>
        <ReturnMilestoneProgress currentMilestone={order.milestone} status={order.status} />
      </div>

      {/* 6个原子节点时间轴 */}
      <div className="glass-panel p-4">
        <h3 className="text-sm font-bold text-white mb-3">全流程原子节点（6节点）</h3>
        <div className="space-y-0">
          {RETURN_NODES.map((node, idx) => {
            const time = order.nodeTimes?.[idx];
            const isDone = order.currentNode > idx + 1;
            const isCurrent = order.currentNode === idx + 1;
            const Icon = rtNodeIcons[idx];
            const actual = order.nodeActualHours[idx];
            const isOverdue = order.nodeOverdue[idx];
            const msLabel = RETURN_MILESTONES.find(m => m.id === node.milestone)?.label;
            return (
              <div key={node.id} className="flex items-start gap-3 relative">
                {idx < RETURN_NODES.length - 1 && <div className="absolute left-[18px] top-8 w-px h-full" style={{ background: isDone ? 'rgba(52,211,153,0.3)' : 'rgba(100,116,139,0.1)' }} />}
                <div className={`relative z-10 flex items-center justify-center w-9 h-9 rounded-full border-2 shrink-0 ${isDone ? 'border-emerald-500 bg-emerald-500/10' : isCurrent ? 'border-sky-500 bg-sky-500/10' : 'border-slate-600 bg-slate-800'}`}>
                  <Icon className="w-4 h-4" style={{ color: isDone ? '#34d399' : isCurrent ? '#60a5fa' : '#475569' }} />
                </div>
                <div className="flex-1 pb-4">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold ${isDone ? 'text-emerald-400' : isCurrent ? 'text-sky-400' : 'text-slate-500'}`}>{node.name}</span>
                    {isCurrent && <span className="px-1.5 py-0.5 rounded text-xs" style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa' }}>进行中</span>}
                    <span className="text-[9px] px-1 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.05)', color: '#64748b' }}>{msLabel}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">{node.nameEn} · SLA: {node.slaHours}h</div>
                  {actual !== null && (
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[11px] text-slate-400 font-mono-data">实际: {actual}h</span>
                      <span className={`text-[11px] font-mono-data ${isOverdue ? 'text-rose-400' : 'text-emerald-400'}`}>{isOverdue ? '超时' : '正常'}</span>
                    </div>
                  )}
                  {time && <div className="text-[11px] text-slate-400 font-mono-data mt-0.5">{time}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
