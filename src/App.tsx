import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DashboardProvider, useDashboard } from '@/context/DashboardContext';
import { TopNavigation } from '@/components/TopNavigation';
import { WorldMap } from '@/components/WorldMap';
import { KPICard } from '@/components/KPICard';
import { ProcessFlow, MilestoneProgress } from '@/components/ProcessFlow';
import { ReturnsDashboard, ReturnOrderDetail } from '@/components/ReturnsDashboard';
import { TimelineDashboard } from '@/components/TimelineDashboard';
import { TimeRangeSelector } from '@/components/TimeRangeSelector';
import { GlassTooltip, useTooltip } from '@/components/GlassTooltip';
import { CarrierPortal } from '@/components/CarrierPortal';
import {
  KPI_DATA, ORDERS, RETURN_ORDERS, CARRIERS, NODES,
  getSupplier, getForwarder, getRouteNodes, getRouteCategoryColor, getRouteCategoryBg,
  MILESTONES, filterOrdersByTimeRange, generateNodeStats, generateMilestoneStats,
} from '@/data/mockData';
import type { Order, ReturnOrder, TimeRangeValue, RouteCategory } from '@/types';
import gsap from 'gsap';
import {
  ChevronRight, AlertTriangle, Package,
  TrendingUp, TrendingDown, Minus,
  Truck, PlaneTakeoff, ClipboardCheck,
  FileCheck, Route, PlaneLanding, Building2,
} from 'lucide-react';
import * as echarts from 'echarts';

// Helper: get current node name for an order
function getOrderCurrentNodeName(order: Order): string {
  if (order.routeCategory) {
    const nodes = getRouteNodes(order.routeCategory);
    return nodes[order.node - 1]?.name || '-';
  }
  return NODES[order.node - 1]?.name || '-';
}

function getOrderCurrentMilestoneLabel(order: Order): string {
  return MILESTONES.find(m => m.id === order.milestone)?.label || '-';
}

// ============================================================
// 1. 全链路监控
// ============================================================
const OverviewDashboard: React.FC<{ onSelectOrder: (id: string) => void }> = ({ onSelectOrder }) => {
  const { show, hide, move } = useTooltip();
  const [orderFilter, setOrderFilter] = useState<'全部' | '紧急' | '常规' | '返回件'>('全部');
  const [routeFilter, setRouteFilter] = useState<'全部' | 'dom' | 'a' | 'b' | 'c'>('全部');
  const [statusFilter, setStatusFilter] = useState<'全部' | '正常' | '超时'>('全部');
  const [timeRange, setTimeRange] = useState<TimeRangeValue>('month');
  const [nodeStatsRoute, setNodeStatsRoute] = useState<RouteCategory>('c');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      gsap.fromTo(contentRef.current.querySelectorAll('.anim-in'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.06, ease: 'power2.out' });
    }
  }, []);

  const timeFilteredOrders = filterOrdersByTimeRange(ORDERS, timeRange);
  const milestoneStats = generateMilestoneStats(timeFilteredOrders);
  
  const filteredOrders = timeFilteredOrders.filter(o => {
    if (orderFilter === '紧急' && o.urgency !== 'AOG') return false;
    if (orderFilter === '常规' && o.urgency !== '常规') return false;
    if (orderFilter === '返回件' && o.urgency !== '返回件') return false;
    if (routeFilter !== '全部' && o.routeCategory !== routeFilter) return false;
    if (statusFilter === '正常' && (o.status === 'overdue' || o.status === 'warning')) return false;
    if (statusFilter === '超时' && o.status !== 'overdue') return false;
    return true;
  });
  
  const nodeStats = generateNodeStats(timeFilteredOrders, nodeStatsRoute);

  const urgencyTag = (u: string) => {
    if (u === 'AOG') return <span className="tag tag-aog">AOG</span>;
    if (u === '返回件') return <span className="tag tag-rtn">返回件</span>;
    return <span className="tag tag-normal">常规</span>;
  };

  return (
    <div ref={contentRef} className="space-y-4">
      {/* Global Time Range Selector */}
      <div className="anim-in flex items-center justify-between glass-panel p-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-400">统计周期:</span>
          {([
            { key: 'today' as TimeRangeValue, label: '今日' },
            { key: 'week' as TimeRangeValue, label: '近7天' },
            { key: 'month' as TimeRangeValue, label: '近30天' },
            { key: 'quarter' as TimeRangeValue, label: '本季度' },
          ]).map(t => (
            <button key={t.key} onClick={() => setTimeRange(t.key)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: timeRange === t.key ? 'rgba(0,212,170,0.15)' : 'transparent',
                color: timeRange === t.key ? '#00d4aa' : '#64748b',
                border: timeRange === t.key ? '1px solid rgba(0,212,170,0.3)' : '1px solid transparent',
              }}>
              {t.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          当前筛选: <span className="text-slate-300 font-mono-data">{timeFilteredOrders.length}</span> 单 / 总计 <span className="text-slate-300 font-mono-data">{ORDERS.length}</span> 单
        </span>
      </div>

      {/* KPI Row */}
      <div className="anim-in grid grid-cols-5 gap-3">
        {KPI_DATA.map((kpi, idx) => (
          <KPICard key={kpi.label} kpi={kpi} index={idx} onHover={(e, k) => show(e, k.label, k.tooltip)} onLeave={hide} onMove={move} />
        ))}
      </div>

      {/* Map + Order List */}
      <div className="anim-in grid grid-cols-5 gap-3" style={{ height: '420px' }}>
        <div className="col-span-3"><WorldMap /></div>
        <div className="col-span-2 glass-panel p-3 flex flex-col overflow-hidden" style={{ height: '420px' }}>
          <div className="flex items-center justify-between mb-2 shrink-0">
            <h3 className="text-sm font-bold text-white">在途订单监控</h3>
            <span className="text-xs text-slate-400">实时更新</span>
          </div>
          {/* Type filters */}
          <div className="flex gap-1 mb-1.5 shrink-0">
            {(['全部', '紧急', '常规', '返回件'] as const).map(f => (
              <button key={f} onClick={() => setOrderFilter(f)}
                className="px-2 py-0.5 rounded text-xs transition-all"
                style={{ background: orderFilter === f ? 'rgba(59,130,246,0.15)' : 'transparent', color: orderFilter === f ? '#60a5fa' : '#64748b', border: orderFilter === f ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent' }}>
                {f}
              </button>
            ))}
          </div>
          {/* Route filters */}
          <div className="flex gap-1 mb-1.5 shrink-0">
            {([
              { key: '全部' as const, label: '全部', color: '#64748b' },
              { key: 'dom' as const, label: '国内', color: '#2ed573' },
              { key: 'a' as const, label: '海外A-香港', color: '#00d4aa' },
              { key: 'b' as const, label: '海外B-直飞', color: '#1e90ff' },
              { key: 'c' as const, label: '海外C-快递', color: '#ffa502' },
            ]).map(f => (
              <button key={f.key} onClick={() => setRouteFilter(f.key)}
                className="px-2 py-0.5 rounded text-xs transition-all"
                style={{ background: routeFilter === f.key ? `${f.color}15` : 'transparent', color: routeFilter === f.key ? f.color : '#64748b', border: routeFilter === f.key ? `1px solid ${f.color}30` : '1px solid transparent' }}>
                {f.label}
              </button>
            ))}
          </div>
          {/* Status filters */}
          <div className="flex gap-1 mb-2 shrink-0">
            {(['全部', '正常', '超时'] as const).map(f => (
              <button key={f} onClick={() => setStatusFilter(f)}
                className="px-2 py-0.5 rounded text-xs transition-all"
                style={{ background: statusFilter === f ? 'rgba(16,185,129,0.1)' : 'transparent', color: statusFilter === f ? '#34d399' : '#64748b' }}>
                {f}
              </button>
            ))}
          </div>
          {/* Column headers */}
          <div className="grid gap-1 px-1 py-1 text-sm text-slate-500 font-medium shrink-0" style={{ gridTemplateColumns: '72px 36px 80px 60px 1fr 52px' }}>
            <span>订单号</span><span>类型</span><span>线路</span><span>ETA</span><span>里程碑进度</span><span>时效</span>
          </div>
          {/* Rows */}
          <div className="flex-1 overflow-y-auto scrollbar-thin min-h-0">
            {filteredOrders.map(o => {
              const pct = Math.round((o.elapsedHours / o.totalSlaHours) * 100);
              return (
                <div key={o.id} className="grid gap-1 px-1 py-2 items-center rounded hover:bg-white/5 cursor-pointer transition-colors text-xs"
                  style={{ gridTemplateColumns: '72px 36px 80px 60px 1fr 52px' }}
                  onClick={() => onSelectOrder(o.id)}>
                  <span className="text-sky-400 font-mono-data truncate">{o.po}</span>
                  <span>{urgencyTag(o.urgency)}</span>
                  <span>
                    <span className="px-1 py-0.5 rounded text-sm font-medium" style={{
                      background: getRouteCategoryBg(o.routeCategory),
                      color: getRouteCategoryColor(o.routeCategory),
                    }}>
                      {o.routeCategoryLabel}
                    </span>
                  </span>
                  <span className="text-slate-400 font-mono-data">{o.eta.includes('完成') ? o.eta : o.eta.split(' ')[1]}</span>
                  <div className="min-w-0">
                    <MilestoneProgress
                      category={o.routeCategory}
                      currentMilestone={o.milestone}
                      status={o.status}
                      variant="compact"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className={`font-mono-data font-semibold ${pct > 100 ? 'text-rose-400' : pct > 80 ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {o.elapsedHours}h
                    </span>
                    <span className="text-[10px] text-slate-500">/{o.totalSlaHours}h</span>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Summary */}
          <div className="flex items-center justify-between mt-2 pt-2 shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <span className="text-xs text-slate-400">共 <span className="text-white font-mono-data font-semibold">{filteredOrders.length}</span> 单</span>
            <div className="flex gap-2">
              <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /><span className="text-sm text-slate-400">{filteredOrders.filter(o => o.status === 'normal' || o.status === 'completed').length}</span></div>
              <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-amber-500" /><span className="text-sm text-slate-400">{filteredOrders.filter(o => o.status === 'warning').length}</span></div>
              <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-rose-500" /><span className="text-sm text-slate-400">{filteredOrders.filter(o => o.status === 'overdue').length}</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* AOG Orders */}
      <div className="anim-in glass-panel p-4">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-rose-500" />
          <h3 className="text-sm font-bold text-white">AOG订单专项展示</h3>
          <span className="text-xs text-rose-400 font-mono-data ml-2">{ORDERS.filter(o => o.urgency === 'AOG').length} 单紧急处理中</span>
        </div>
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-slate-500 border-b border-white/8">
                <th className="text-left py-2 px-2">AOG订单号</th>
                <th className="text-left py-2 px-2">当前节点</th>
                <th className="text-left py-2 px-2">状态</th>
                <th className="text-left py-2 px-2">延误原因</th>
                <th className="text-left py-2 px-2">负责货代</th>
                <th className="text-left py-2 px-2">当前坐标</th>
                <th className="text-left py-2 px-2">计划航班</th>
                <th className="text-left py-2 px-2">操作</th>
              </tr>
            </thead>
            <tbody>
              {ORDERS.filter(o => o.urgency === 'AOG').map(o => {
                const fwd = getForwarder(o.forwarder);
                const overdueReason = o.status === 'overdue' ? '货代提货延迟' : o.node <= 4 ? '供应商备货中' : '航班调度中';
                return (
                  <tr key={o.id} className="border-b border-white/4 hover:bg-white/5 transition-colors">
                    <td className="py-2 px-2"><span className="text-fuchsia-400 font-mono-data font-semibold">{o.po}</span></td>
                    <td className="py-2 px-2 text-slate-300">{getOrderCurrentNodeName(o)}</td>
                    <td className="py-2 px-2">{o.status === 'overdue' ? <span className="tag tag-status-overdue">超时</span> : <span className="tag tag-status-done">正常</span>}</td>
                    <td className="py-2 px-2 text-slate-400">{overdueReason}</td>
                    <td className="py-2 px-2 text-slate-300">{fwd?.name || o.forwarder}</td>
                    <td className="py-2 px-2 text-slate-400 font-mono-data">{o.lat?.toFixed(1)},{o.lng?.toFixed(1)}</td>
                    <td className="py-2 px-2 text-slate-400 font-mono-data">{o.flight || '-'}</td>
                    <td className="py-2 px-2"><button className="btn btn-primary text-xs py-1 px-2" onClick={() => onSelectOrder(o.id)}>查看详情</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 全流程统一里程碑看板 */}
      <div className="anim-in glass-panel p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold text-white">全流程统一里程碑看板</h3>
            <span className="text-xs text-slate-400">基于当前筛选周期统计</span>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-3">
          {milestoneStats.map((stat) => {
            const isOverall = stat.milestoneId === 'all';
            const healthColor = stat.overdueRate > 30 ? '#ef4444' : stat.overdueRate > 15 ? '#f59e0b' : '#10b981';
            const healthBg = stat.overdueRate > 30 ? 'rgba(239,68,68,0.1)' : stat.overdueRate > 15 ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)';
            return (
              <div key={stat.milestoneId} className="p-3 rounded-lg" style={{
                background: isOverall ? 'rgba(0,212,170,0.08)' : 'rgba(255,255,255,0.03)',
                border: isOverall ? '1px solid rgba(0,212,170,0.3)' : '1px solid rgba(255,255,255,0.06)',
              }}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-semibold ${isOverall ? 'text-sky-400' : 'text-white'}`}>{stat.milestoneName}</span>
                  <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: healthBg, color: healthColor }}>
                    {stat.overdueRate > 0 ? `超${stat.overdueRate}%` : '正常'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-lg font-bold text-white font-mono-data">{stat.totalOrders}</div>
                    <div className="text-xs text-slate-500">总订单</div>
                  </div>
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-lg font-bold font-mono-data" style={{ color: stat.overdueOrders > 0 ? '#ef4444' : '#10b981' }}>{stat.overdueOrders}</div>
                    <div className="text-xs text-slate-500">超时单</div>
                  </div>
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-sm font-bold text-sky-400 font-mono-data">{stat.slaHours}h</div>
                    <div className="text-xs text-slate-500">SLA标准</div>
                  </div>
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-sm font-bold font-mono-data" style={{ color: stat.avgDelayHours > 5 ? '#ef4444' : stat.avgDelayHours > 2 ? '#f59e0b' : '#10b981' }}>
                      {stat.avgDelayHours}h
                    </div>
                    <div className="text-xs text-slate-500">平均延迟</div>
                  </div>
                </div>
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>准时率</span>
                    <span className="font-mono-data" style={{ color: stat.onTimeRate >= 90 ? '#10b981' : '#f59e0b' }}>{stat.onTimeRate}%</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <div className="h-full rounded-full transition-all" style={{ width: `${stat.onTimeRate}%`, background: stat.onTimeRate >= 90 ? '#10b981' : stat.onTimeRate >= 75 ? '#f59e0b' : '#ef4444' }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 环节时效统计看板 */}
      <div className="anim-in glass-panel p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold text-white">环节时效统计看板</h3>
            <span className="text-xs text-slate-400">基于当前筛选周期统计</span>
          </div>
          <div className="flex gap-1">
            {([
              { key: 'dom' as RouteCategory, label: '国内', color: '#2ed573' },
              { key: 'a' as RouteCategory, label: '海外A-香港中转', color: '#00d4aa' },
              { key: 'b' as RouteCategory, label: '海外B-直飞', color: '#1e90ff' },
              { key: 'c' as RouteCategory, label: '海外C-快递直达', color: '#ffa502' },
            ]).map(r => (
              <button key={r.key} onClick={() => setNodeStatsRoute(r.key)}
                className="px-3 py-1 rounded text-sm font-medium transition-all"
                style={{
                  background: nodeStatsRoute === r.key ? `${r.color}15` : 'transparent',
                  color: nodeStatsRoute === r.key ? r.color : '#64748b',
                  border: nodeStatsRoute === r.key ? `1px solid ${r.color}30` : '1px solid transparent',
                }}>
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Node Stats Grid */}
        <div className="grid grid-cols-5 gap-3">
          {nodeStats.map((stat) => {
            const healthColor = stat.overdueRate > 30 ? '#ef4444' : stat.overdueRate > 15 ? '#f59e0b' : '#10b981';
            const healthBg = stat.overdueRate > 30 ? 'rgba(239,68,68,0.1)' : stat.overdueRate > 15 ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)';
            const isSelected = selectedNodeId === stat.nodeId;
            return (
              <div
                key={stat.nodeId}
                className="p-3 rounded-lg cursor-pointer transition-all hover:bg-white/5"
                style={{
                  background: isSelected ? 'rgba(0,212,170,0.08)' : 'rgba(255,255,255,0.03)',
                  border: isSelected ? '1px solid rgba(0,212,170,0.4)' : '1px solid rgba(255,255,255,0.06)',
                }}
                onClick={() => setSelectedNodeId(isSelected ? null : stat.nodeId)}
                title="点击查看该节点订单详情"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-white">{stat.nodeName}</span>
                  <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: healthBg, color: healthColor }}>
                    {stat.overdueRate > 0 ? `超${stat.overdueRate}%` : '正常'}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mb-2">{stat.nodeNameEn}</div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-sm font-bold text-white font-mono-data">{stat.totalOrders}</div>
                    <div className="text-xs text-slate-500">总订单</div>
                  </div>
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-sm font-bold font-mono-data" style={{ color: stat.overdueOrders > 0 ? '#ef4444' : '#10b981' }}>{stat.overdueOrders}</div>
                    <div className="text-xs text-slate-500">超时单</div>
                  </div>
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-sm font-bold text-sky-400 font-mono-data">{stat.slaHours}h</div>
                    <div className="text-xs text-slate-500">SLA标准</div>
                  </div>
                  <div className="text-center p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <div className="text-sm font-bold font-mono-data" style={{ color: stat.avgDelayHours > 5 ? '#ef4444' : stat.avgDelayHours > 2 ? '#f59e0b' : '#10b981' }}>
                      {stat.avgDelayHours}h
                    </div>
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
                
                {isSelected && (
                  <div className="mt-3 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-sky-400">该节点订单明细</span>
                      <span className="text-xs text-slate-500">{stat.totalOrders} 单</span>
                    </div>
                    <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
                      {timeFilteredOrders.filter(o => {
                        if (o.routeCategory !== nodeStatsRoute) return false;
                        const nodes = getRouteNodes(o.routeCategory);
                        const nodeIdx = nodes.findIndex(n => n.id === stat.nodeId);
                        if (nodeIdx === -1) return false;
                        return o.node > nodeIdx || (o.node === nodeIdx + 1 && o.nodeActualHours[nodeIdx] !== null);
                      }).map(o => {
                        const nodes = getRouteNodes(o.routeCategory);
                        const nodeIdx = nodes.findIndex(n => n.id === stat.nodeId);
                        const actual = o.nodeActualHours[nodeIdx];
                        const isOverdue = o.nodeOverdue[nodeIdx];
                        const sla = o.urgency === 'AOG' ? nodes[nodeIdx].aogHours : nodes[nodeIdx].normalHours;
                        return (
                          <div key={o.id} className="flex items-center justify-between py-1.5 px-2 rounded" style={{ background: 'rgba(255,255,255,0.03)' }}>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-sky-400 font-mono-data">{o.po}</span>
                              <span className={`tag ${o.urgency === 'AOG' ? 'tag-aog' : 'tag-normal'}`}>{o.urgency}</span>
                            </div>
                            <div className="flex items-center gap-3 text-xs">
                              <span className="text-slate-400">SLA: <span className="font-mono-data">{sla}h</span></span>
                              <span className={isOverdue ? 'text-rose-400 font-mono-data' : 'text-emerald-400 font-mono-data'}>
                                实际: {actual}h
                              </span>
                              <span className={isOverdue ? 'text-rose-400' : 'text-emerald-400'}>
                                {isOverdue ? '超时' : '正常'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};



// ============================================================
// 3. 货代履约 (with Radar Chart)
// ============================================================
const ForwarderDashboard: React.FC<{ onSelectOrder: (id: string) => void }> = ({ onSelectOrder }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [sortBy, setSortBy] = useState<'composite' | 'delay'>('composite');
  const radarRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const radarCharts = useRef<Map<string, echarts.ECharts>>(new Map());

  useEffect(() => {
    if (contentRef.current) {
      gsap.fromTo(contentRef.current.querySelectorAll('.ff-anim'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, ease: 'power2.out' });
    }
  }, []);

  // Initialize radar charts per carrier
  useEffect(() => {
    CARRIERS.forEach(c => {
      const el = radarRefs.current.get(c.id);
      if (!el) return;
      if (radarCharts.current.has(c.id)) radarCharts.current.get(c.id)!.dispose();
      const chart = echarts.init(el);
      const option: echarts.EChartsOption = {
        backgroundColor: 'transparent',
        radar: {
          indicator: [
            { name: '提货', max: 100 },
            { name: '机场', max: 100 },
            { name: '交付', max: 100 },
            { name: '准时率', max: 100 },
            { name: '上传率', max: 100 },
          ],
          shape: 'polygon',
          splitNumber: 4,
          axisName: { color: '#64748b', fontSize: 9 },
          splitLine: { lineStyle: { color: 'rgba(100,116,139,0.1)' } },
          splitArea: { show: false },
          axisLine: { lineStyle: { color: 'rgba(100,116,139,0.1)' } },
          radius: '65%',
        },
        series: [{
          type: 'radar',
          data: [{
            value: [c.pickupTimeliness, c.airportOpTimeliness, c.deliveryTimeliness, c.onTimeRate, c.uploadRate],
            name: c.name,
            areaStyle: { color: c.compositeScore >= 90 ? 'rgba(16,185,129,0.2)' : c.compositeScore >= 85 ? 'rgba(59,130,246,0.2)' : 'rgba(239,68,68,0.2)' },
            lineStyle: { color: c.compositeScore >= 90 ? '#10b981' : c.compositeScore >= 85 ? '#3b82f6' : '#ef4444', width: 1.5 },
            itemStyle: { color: c.compositeScore >= 90 ? '#10b981' : c.compositeScore >= 85 ? '#3b82f6' : '#ef4444' },
          }],
        }],
        tooltip: {
          trigger: 'item',
          backgroundColor: '#1e293b',
          borderColor: '#334155',
          textStyle: { color: '#e2e8f0', fontSize: 11 },
        },
      };
      chart.setOption(option);
      radarCharts.current.set(c.id, chart);
    });

    const handleResize = () => radarCharts.current.forEach(c => c.resize());
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      radarCharts.current.forEach(c => c.dispose());
    };
  }, []);

  const sortedCarriers = [...CARRIERS].sort((a, b) => sortBy === 'composite' ? b.compositeScore - a.compositeScore : b.delayRatio - a.delayRatio);

  const TrendIcon = ({ trend }: { trend: string }) => {
    if (trend === 'up') return <TrendingUp className="w-3 h-3 text-emerald-400" />;
    if (trend === 'down') return <TrendingDown className="w-3 h-3 text-rose-400" />;
    return <Minus className="w-3 h-3 text-slate-400" />;
  };

  const delayedOrders = [...ORDERS].filter(o => o.status === 'overdue' || o.status === 'warning').slice(0, 5);

  return (
    <div ref={contentRef} className="space-y-4">
      <div className="ff-anim flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">货代履约看板</h2>
          <p className="text-xs text-slate-400 mt-1">5家核心货代综合评分（雷达图）与延误订单分析</p>
        </div>
        <div className="flex items-center gap-3">
          <TimeRangeSelector />
          <div className="flex gap-1">
            {([['composite', '综合评分'], ['delay', '延误排名']] as const).map(([key, label]) => (
              <button key={key} onClick={() => setSortBy(key)}
                className="px-3 py-1 rounded text-xs transition-all"
                style={{ background: sortBy === key ? 'rgba(59,130,246,0.15)' : 'transparent', color: sortBy === key ? '#60a5fa' : '#64748b', border: sortBy === key ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent' }}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Radar Grid - 5 carriers */}
      <div className="ff-anim grid grid-cols-5 gap-3">
        {sortedCarriers.map((c) => (
          <div key={c.id} className="glass-panel p-3 flex flex-col">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-semibold text-white truncate">{c.name.split(' ')[0]}</span>
              <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: c.type === '海外' ? 'rgba(59,130,246,0.1)' : 'rgba(16,185,129,0.1)', color: c.type === '海外' ? '#60a5fa' : '#34d399' }}>{c.type}</span>
            </div>
            <div ref={el => { if (el) radarRefs.current.set(c.id, el); }} style={{ height: '160px' }} />
            <div className="flex items-center justify-between mt-1">
              <div className="text-center">
                <div className="text-lg font-bold font-mono-data" style={{ color: c.compositeScore >= 90 ? '#34d399' : c.compositeScore >= 85 ? '#60a5fa' : '#f87171' }}>{c.compositeScore}</div>
                <div className="text-sm text-slate-500">综合分</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold font-mono-data text-white">{c.onTimeRate}%</div>
                <div className="text-sm text-slate-500">准时率</div>
              </div>
              <TrendIcon trend={c.trend} />
            </div>
          </div>
        ))}
      </div>

      {/* Detail Table + Top Delayed */}
      <div className="ff-anim grid grid-cols-2 gap-4">
        {/* Carrier Detail */}
        <div className="glass-panel p-4">
          <h3 className="text-sm font-bold text-white mb-3">货代履约详情</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-500 border-b border-white/8">
                  <th className="text-left py-2 px-1">排名</th>
                  <th className="text-left py-2 px-1">货代</th>
                  <th className="text-left py-2 px-1">提货</th>
                  <th className="text-left py-2 px-1">机场</th>
                  <th className="text-left py-2 px-1">交付</th>
                  <th className="text-left py-2 px-1">准时率</th>
                  <th className="text-left py-2 px-1">上传率</th>
                  <th className="text-left py-2 px-1">综合分</th>
                </tr>
              </thead>
              <tbody>
                {sortedCarriers.map((c, idx) => (
                  <tr key={c.id} className="border-b border-white/4 hover:bg-white/5 transition-colors">
                    <td className="py-2 px-1">
                      <span className="font-mono-data font-bold" style={{ color: idx === 0 ? '#fbbf24' : '#94a3b8' }}>#{idx + 1}</span>
                    </td>
                    <td className="py-2 px-1 text-white">{c.name.split(' ')[0]}</td>
                    <td className="py-2 px-1 font-mono-data" style={{ color: c.pickupTimeliness >= 90 ? '#34d399' : '#fbbf24' }}>{c.pickupTimeliness}</td>
                    <td className="py-2 px-1 font-mono-data" style={{ color: c.airportOpTimeliness >= 90 ? '#34d399' : '#fbbf24' }}>{c.airportOpTimeliness}</td>
                    <td className="py-2 px-1 font-mono-data" style={{ color: c.deliveryTimeliness >= 90 ? '#34d399' : '#fbbf24' }}>{c.deliveryTimeliness}</td>
                    <td className="py-2 px-1 font-mono-data text-white">{c.onTimeRate}%</td>
                    <td className="py-2 px-1 font-mono-data" style={{ color: c.uploadRate >= 90 ? '#34d399' : '#fbbf24' }}>{c.uploadRate}%</td>
                    <td className="py-2 px-1 font-mono-data font-bold" style={{ color: c.compositeScore >= 90 ? '#34d399' : c.compositeScore >= 85 ? '#60a5fa' : '#f87171' }}>{c.compositeScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Delayed */}
        <div className="glass-panel p-4">
          <h3 className="text-sm font-bold text-white mb-3">延误最严重 Top 订单</h3>
          <div className="space-y-2">
            {delayedOrders.map((o, idx) => {
              const fwd = getForwarder(o.forwarder);
              return (
                <div key={o.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer" onClick={() => onSelectOrder(o.id)}>
                  <span className="text-rose-500 font-mono-data font-bold text-sm">#{idx + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-white font-medium truncate">{o.po}</span>
                      {o.urgency === 'AOG' ? <span className="tag tag-aog">AOG</span> : o.urgency === '返回件' ? <span className="tag tag-rtn">返回件</span> : <span className="tag tag-normal">常规</span>}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-400">{fwd?.name || o.forwarder}</span>
                      <span className="text-xs text-slate-500">{getOrderCurrentNodeName(o)}</span>
                    </div>
                  </div>
                  <span className="tag tag-status-overdue">超时</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// 4. 订单管理
// ============================================================
const OrderManagementDashboard: React.FC<{ onSelectOrder: (id: string) => void }> = ({ onSelectOrder }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [filterType, setFilterType] = useState<'all' | 'AOG' | '常规'>('all');
  const [filterRoute, setFilterRoute] = useState<'all' | 'dom' | 'a' | 'b' | 'c'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'normal' | 'warning' | 'overdue'>('all');

  useEffect(() => {
    if (contentRef.current) {
      gsap.fromTo(contentRef.current.querySelectorAll('.om-anim'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, ease: 'power2.out' });
    }
  }, []);

  const filtered = ORDERS.filter(o => {
    if (filterType !== 'all' && o.urgency !== filterType) return false;
    if (filterRoute !== 'all' && o.routeCategory !== filterRoute) return false;
    if (filterStatus !== 'all' && o.status !== filterStatus) return false;
    return true;
  });

  const urgencyTag = (u: string) => {
    if (u === 'AOG') return <span className="tag tag-aog">AOG</span>;
    if (u === '返回件') return <span className="tag tag-rtn">返回件</span>;
    return <span className="tag tag-normal">常规</span>;
  };

  return (
    <div ref={contentRef} className="space-y-4">
      <div className="om-anim flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">订单管理</h2>
          <p className="text-xs text-slate-400 mt-1">在途订单全链路追踪、状态管理与详情查询</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)' }}>
            {([['all', '全部'], ['AOG', 'AOG'], ['常规', '常规']] as const).map(([key, label]) => (
              <button key={key} onClick={() => setFilterType(key)}
                className="px-3 py-1 rounded text-sm font-medium transition-all"
                style={{ background: filterType === key ? 'rgba(59,130,246,0.15)' : 'transparent', color: filterType === key ? '#60a5fa' : '#64748b' }}>{label}</button>
            ))}
          </div>
          <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)' }}>
            {([
              { key: 'all' as const, label: '全部', color: '#64748b' },
              { key: 'dom' as const, label: '国内', color: '#2ed573' },
              { key: 'a' as const, label: '海外A', color: '#00d4aa' },
              { key: 'b' as const, label: '海外B', color: '#1e90ff' },
              { key: 'c' as const, label: '海外C', color: '#ffa502' },
            ]).map(f => (
              <button key={f.key} onClick={() => setFilterRoute(f.key)}
                className="px-3 py-1 rounded text-sm font-medium transition-all"
                style={{ background: filterRoute === f.key ? `${f.color}15` : 'transparent', color: filterRoute === f.key ? f.color : '#64748b' }}>{f.label}</button>
            ))}
          </div>
          <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)' }}>
            {[
              { key: 'all' as const, label: '全部', color: '#64748b' },
              { key: 'normal' as const, label: '正常', color: '#34d399' },
              { key: 'warning' as const, label: '预警', color: '#fbbf24' },
              { key: 'overdue' as const, label: '超时', color: '#f87171' },
            ].map(f => (
              <button key={f.key} onClick={() => setFilterStatus(f.key)}
                className="px-3 py-1 rounded text-sm font-medium transition-all flex items-center gap-1"
                style={{ background: filterStatus === f.key ? `${f.color}15` : 'transparent', color: filterStatus === f.key ? f.color : '#64748b' }}>
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: f.color }} />{f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Cards - moved above table */}
      <div className="om-anim grid grid-cols-4 gap-4">
        <div className="glass-panel p-4 flex items-center gap-4">
          <Package className="w-8 h-8 text-blue-400" />
          <div><div className="text-2xl font-bold text-white font-mono-data">{ORDERS.length}</div><div className="text-xs text-slate-400">在途订单总数</div></div>
        </div>
        <div className="glass-panel p-4 flex items-center gap-4">
          <AlertTriangle className="w-8 h-8 text-rose-400" />
          <div><div className="text-2xl font-bold text-rose-400 font-mono-data">{ORDERS.filter(o => o.urgency === 'AOG').length}</div><div className="text-xs text-slate-400">AOG紧急订单</div></div>
        </div>
        <div className="glass-panel p-4 flex items-center gap-4">
          <Truck className="w-8 h-8 text-amber-400" />
          <div><div className="text-2xl font-bold text-amber-400 font-mono-data">{ORDERS.filter(o => o.status === 'warning' || o.status === 'overdue').length}</div><div className="text-xs text-slate-400">预警/风险订单</div></div>
        </div>
        <div className="glass-panel p-4 flex items-center gap-4">
          <Package className="w-8 h-8 text-emerald-400" />
          <div><div className="text-2xl font-bold text-emerald-400 font-mono-data">{new Set(ORDERS.map(o => o.forwarder)).size}</div><div className="text-xs text-slate-400">涉及货代数</div></div>
        </div>
      </div>

      {/* Order Table */}
      <div className="om-anim glass-panel overflow-hidden">
        <div className="grid gap-2 px-5 py-3 items-center text-sm text-slate-500 font-semibold border-b border-white/8" style={{ gridTemplateColumns: '40px 120px 52px 80px 100px 80px 100px 60px 1fr 80px', background: 'rgba(255,255,255,0.02)' }}>
          <span>#</span><span>订单号</span><span>类型</span><span>线路</span><span>货代</span><span>状态</span><span>ETA</span><span>进度</span><span>里程碑进度</span><span>时效</span>
        </div>
        <div className="max-h-[480px] overflow-y-auto scrollbar-thin">
          {filtered.map((order, idx) => {
            const pct = Math.round((order.elapsedHours / order.totalSlaHours) * 100);
            return (
              <div key={order.id} className="grid gap-2 px-5 py-3 items-center transition-all hover:bg-white/5 text-[12px] border-b border-white/3 cursor-pointer" style={{ gridTemplateColumns: '40px 120px 52px 80px 100px 80px 100px 60px 1fr 80px' }} onClick={() => onSelectOrder(order.id)}>
                <span className="font-mono-data text-slate-500">{idx + 1}</span>
                <span className="font-mono-data text-white truncate">{order.po}</span>
                <span>{urgencyTag(order.urgency)}</span>
                <span>
                  <span className="px-1.5 py-0.5 rounded text-xs font-medium" style={{
                    background: getRouteCategoryBg(order.routeCategory),
                    color: getRouteCategoryColor(order.routeCategory),
                  }}>
                    {order.routeCategoryLabel}
                  </span>
                </span>
                <span className="text-slate-400 truncate">{getForwarder(order.forwarder)?.name || order.forwarder}</span>
                <span>{order.status === 'overdue' ? <span className="tag tag-status-overdue">超时</span> : order.status === 'warning' ? <span className="tag tag-status-warn">预警</span> : <span className="tag tag-status-done">正常</span>}</span>
                <span className="text-white font-mono-data">{order.eta}</span>
                <span className="text-sky-400 font-mono-data">{order.progress}%</span>
                <div className="min-w-0">
                  <MilestoneProgress
                    category={order.routeCategory}
                    currentMilestone={order.milestone}
                    status={order.status}
                    variant="compact"
                  />
                </div>
                <div className="flex flex-col">
                  <span className={`font-mono-data font-semibold ${pct > 100 ? 'text-rose-400' : pct > 80 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {order.elapsedHours}h
                  </span>
                  <span className="text-sm text-slate-500">/{order.totalSlaHours}h ({pct}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};



// ============================================================
// 订单详情页
// ============================================================
const OrderDetail: React.FC<{ order: Order; onBack: () => void }> = ({ order, onBack }) => {
  const supp = getSupplier(order.supplier);
  const fwd = getForwarder(order.forwarder);

  const nodeIcons = [FileCheck, Package, ClipboardCheck, Truck, PlaneTakeoff, Route, PlaneLanding, Building2, Truck];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="flex items-center gap-1 px-3 py-1.5 rounded text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-all">
          <ChevronRight className="w-3 h-3 rotate-180" /> 返回
        </button>
        <h2 className="text-lg font-bold text-white">订单详情</h2>
        <span className="font-mono-data text-sky-400 font-semibold">{order.po}</span>
        {order.urgency === 'AOG' ? <span className="tag tag-aog">AOG</span> : order.urgency === '返回件' ? <span className="tag tag-rtn">返回件</span> : <span className="tag tag-normal">常规</span>}
        {order.status === 'overdue' ? <span className="tag tag-status-overdue">超时</span> : order.status === 'warning' ? <span className="tag tag-status-warn">预警</span> : <span className="tag tag-status-done">正常</span>}
      </div>

      <div className="grid grid-cols-5 gap-3">
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">件号</div><div className="text-sm text-white font-mono-data">{order.partNo}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">件名</div><div className="text-sm text-white">{order.partName}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">供应商</div><div className="text-sm text-white">{supp?.name || order.supplier} <span className="text-slate-400">({supp?.country || '-'})</span></div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">货代</div><div className="text-sm text-white">{fwd?.name || order.forwarder} <span className="text-slate-400">({fwd?.type || '-'})</span></div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">线路类型</div>
          <div className="text-sm text-white">
            <span className="px-1.5 py-0.5 rounded text-sm font-medium" style={{
              background: getRouteCategoryBg(order.routeCategory),
              color: getRouteCategoryColor(order.routeCategory),
            }}>
              {order.routeCategoryLabel}
            </span>
          </div>
        </div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">ETA</div><div className="text-sm text-white font-mono-data">{order.eta}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">航班</div><div className="text-sm text-white font-mono-data">{order.flight || '待定'}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">货运单号</div><div className="text-sm text-white font-mono-data">{order.awb || '待生成'}</div></div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">时效</div>
          <div className="text-sm font-mono-data">
            <span className={`font-semibold ${order.elapsedHours > order.totalSlaHours ? 'text-rose-400' : 'text-emerald-400'}`}>
              {order.elapsedHours}h
            </span>
            <span className="text-slate-400"> / {order.totalSlaHours}h</span>
          </div>
        </div>
        <div className="glass-panel p-3"><div className="text-xs text-slate-500 mb-1">当前里程碑</div>
          <div className="text-sm text-sky-400 font-semibold">{getOrderCurrentMilestoneLabel(order)}</div>
        </div>
      </div>

      <ProcessFlow order={order} variant="full" />

      {/* Timeline */}
      <div className="glass-panel p-4">
        <h3 className="text-sm font-bold text-white mb-3">全流程时间轴 ({order.routeCategoryLabel})</h3>
        <div className="space-y-0">
          {(() => {
            const routeNodes = getRouteNodes(order.routeCategory);
            return routeNodes.map((node, idx) => {
              const time = order.times?.[idx];
              const isDone = order.node > idx + 1;
              const isCurrent = order.node === idx + 1;
              const Icon = nodeIcons[idx % nodeIcons.length];
              const msLabel = MILESTONES.find(m => m.id === node.milestone)?.label;
              return (
                <div key={node.id} className="flex items-start gap-3 relative">
                  {idx < routeNodes.length - 1 && <div className="absolute left-[18px] top-8 w-px h-full" style={{ background: isDone ? 'rgba(52,211,153,0.3)' : 'rgba(100,116,139,0.1)' }} />}
                  <div className={`relative z-10 flex items-center justify-center w-9 h-9 rounded-full border-2 shrink-0 ${isDone ? 'border-emerald-500 bg-emerald-500/10' : isCurrent ? 'border-sky-500 bg-sky-500/10' : 'border-slate-600 bg-slate-800'}`}>
                    <Icon className="w-4 h-4" style={{ color: isDone ? '#34d399' : isCurrent ? '#60a5fa' : '#475569' }} />
                  </div>
                  <div className="flex-1 pb-4">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold ${isDone ? 'text-emerald-400' : isCurrent ? 'text-sky-400' : 'text-slate-500'}`}>{node.name}</span>
                      {isCurrent && <span className="tag" style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa', fontSize: '9px' }}>进行中</span>}
                      <span className="text-sm px-1 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.05)', color: '#64748b' }}>{msLabel}</span>
                    </div>
                    <div className="text-xs text-slate-500">{node.nameEn} · SLA:{order.urgency === 'AOG' ? node.aogHours : node.normalHours}h</div>
                    {time ? <div className="text-sm text-slate-400 font-mono-data mt-1">{time}</div> : <div className="text-sm text-slate-600 mt-1">--</div>}
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// Main App
// ============================================================
const AppContent: React.FC = () => {
  const { state } = useDashboard();
  const { tooltip } = useTooltip();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedReturnOrder, setSelectedReturnOrder] = useState<ReturnOrder | null>(null);

  const handleSelectOrder = useCallback((id: string) => {
    const o = ORDERS.find(x => x.id === id);
    if (o) setSelectedOrder(o);
  }, []);

  const handleSelectReturn = useCallback((id: string) => {
    const r = RETURN_ORDERS.find(x => x.id === id);
    if (r) setSelectedReturnOrder(r);
  }, []);

  const handleBack = useCallback(() => {
    setSelectedOrder(null);
    setSelectedReturnOrder(null);
  }, []);

  // Carrier Portal view
  if (state.view === 'carrier-portal') {
    return (
      <div className="min-h-screen" style={{ background: '#0b1120' }}>
        <CarrierPortal />
        <GlassTooltip tooltip={tooltip} />
      </div>
    );
  }

  // Order Detail view
  if (selectedOrder) {
    return (
      <div className="min-h-screen" style={{ background: '#0b1120' }}>
        <TopNavigation />
        <main className="pt-[72px] px-6 pb-6">
          <OrderDetail order={selectedOrder} onBack={handleBack} />
        </main>
        <GlassTooltip tooltip={tooltip} />
      </div>
    );
  }

  // Return Order Detail view
  if (selectedReturnOrder) {
    return (
      <div className="min-h-screen" style={{ background: '#0b1120' }}>
        <TopNavigation />
        <main className="pt-[72px] px-6 pb-6">
          <ReturnOrderDetail order={selectedReturnOrder} onBack={handleBack} />
        </main>
        <GlassTooltip tooltip={tooltip} />
      </div>
    );
  }

  // Main Dashboard
  return (
    <div className="min-h-screen" style={{ background: '#0b1120' }}>
      <TopNavigation />
      <main className="pt-[72px] px-6 pb-6">
        {state.activeTab === '全链路监控' && <OverviewDashboard onSelectOrder={handleSelectOrder} />}
        {state.activeTab === '环节时效看板' && <TimelineDashboard />}
        {state.activeTab === '货代履约' && <ForwarderDashboard onSelectOrder={handleSelectOrder} />}
        {state.activeTab === '订单管理' && <OrderManagementDashboard onSelectOrder={handleSelectOrder} />}
        {state.activeTab === '返回件链路' && <ReturnsDashboard onSelectReturn={handleSelectReturn} />}
      </main>
      <GlassTooltip tooltip={tooltip} />
    </div>
  );
};

function App() {
  return (
    <DashboardProvider>
      <AppContent />
    </DashboardProvider>
  );
}

export default App;
