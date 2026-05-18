import React, { useRef, useEffect, useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import * as echarts from 'echarts';
import {
  ORDERS, MILESTONES, MILESTONE_BASE_SLA,
  getRouteNodes, getRouteCategoryLabel, getRouteCategoryColor,
  calculateTotalSla, generateNodeStats, generateMilestoneStats, filterOrdersByTimeRange,
} from '@/data/mockData';
import type { Order, MilestoneId, RouteCategory, TimeRangeValue } from '@/types';
import gsap from 'gsap';

// ============================================================
// 辅助计算函数
// ============================================================

// 计算某订单在某 milestone 下的实际耗时（该 milestone 覆盖的原子节点 actualHours 之和）
function getMilestoneActualHours(order: Order, msId: MilestoneId): number {
  const nodes = getRouteNodes(order.routeCategory);
  let actual = 0;
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].milestone === msId && order.nodeActualHours[i] != null) {
      actual += order.nodeActualHours[i] || 0;
    }
  }
  return actual;
}

// 判断某订单是否经过了某 milestone（即该 milestone 下有已完成节点）
function orderHasMilestoneData(order: Order, msId: MilestoneId): boolean {
  const nodes = getRouteNodes(order.routeCategory);
  return nodes.some((n, i) => n.milestone === msId && order.nodeActualHours[i] != null);
}

// 计算某线路的全链路统计
function calculateRouteStats(orders: Order[], route: RouteCategory) {
  const routeOrders = orders.filter(o => o.routeCategory === route);
  const totalSla = calculateTotalSla(route, false);
  const avgElapsed = routeOrders.length > 0
    ? Math.round(routeOrders.reduce((s, o) => s + o.elapsedHours, 0) / routeOrders.length)
    : 0;
  const avgDelay = routeOrders.length > 0
    ? Math.round(routeOrders.reduce((s, o) => s + Math.max(0, o.elapsedHours - o.totalSlaHours), 0) / routeOrders.length)
    : 0;
  const onTimeCount = routeOrders.filter(o => o.elapsedHours <= o.totalSlaHours).length;
  return {
    route,
    routeLabel: getRouteCategoryLabel(route),
    routeColor: getRouteCategoryColor(route),
    totalSla,
    avgElapsed,
    avgDelay,
    orderCount: routeOrders.length,
    onTimeRate: routeOrders.length > 0 ? Math.round((onTimeCount / routeOrders.length) * 1000) / 10 : 0,
  };
}

// ============================================================
// 组件
// ============================================================

export const TimelineDashboard: React.FC = () => {
  const contentRef = useRef<HTMLDivElement>(null);
  const heatmapRef = useRef<HTMLDivElement>(null);
  const heatmapChart = useRef<echarts.ECharts | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRangeValue>('month');
  const [urgencyFilter, setUrgencyFilter] = useState<'全部' | 'AOG' | '常规'>('全部');
  const [activeRoute, setActiveRoute] = useState<RouteCategory | 'all'>('all');

  useEffect(() => {
    if (contentRef.current) {
      gsap.fromTo(contentRef.current.querySelectorAll('.tl-anim'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, ease: 'power2.out' });
    }
  }, []);

  // 筛选订单
  const filteredOrders = useMemo(() => {
    let orders = filterOrdersByTimeRange(ORDERS, timeRange);
    if (urgencyFilter !== '全部') {
      orders = orders.filter(o => o.urgency === urgencyFilter);
    }
    return orders;
  }, [timeRange, urgencyFilter]);

  // ==================== 第一层：线路全链路时效对比 ====================
  const routeChartData = useMemo(() => {
    const routes: RouteCategory[] = ['dom', 'a', 'b', 'c'];
    return routes.map(route => {
      const stats = calculateRouteStats(filteredOrders, route);
      return {
        name: stats.routeLabel,
        route,
        标准时长: stats.totalSla,
        实际平均: stats.avgElapsed,
        平均延误: stats.avgDelay,
        订单数: stats.orderCount,
        准时率: stats.onTimeRate,
        color: stats.routeColor,
      };
    });
  }, [filteredOrders]);

  // ==================== 第二层：里程碑 × 线路 延迟热力图 ====================
  const heatmapData = useMemo(() => {
    const routes: RouteCategory[] = ['dom', 'a', 'b', 'c'];
    const milestones = ['shipped', 'collection', 'mainline', 'transit', 'clearance', 'delivered'] as MilestoneId[];
    const data: [number, number, number][] = [];

    for (let mi = 0; mi < milestones.length; mi++) {
      for (let ri = 0; ri < routes.length; ri++) {
        const routeOrders = filteredOrders.filter(o => o.routeCategory === routes[ri]);
        const delays: number[] = [];
        for (const order of routeOrders) {
          if (orderHasMilestoneData(order, milestones[mi])) {
            const actual = getMilestoneActualHours(order, milestones[mi]);
            const baseSla = MILESTONE_BASE_SLA[milestones[mi]];
            delays.push(Math.max(0, actual - baseSla));
          }
        }
        const avgDelay = delays.length > 0
          ? Math.round(delays.reduce((a, b) => a + b, 0) / delays.length * 10) / 10
          : 0;
        data.push([ri, mi, avgDelay]);
      }
    }
    return data;
  }, [filteredOrders]);

  // 初始化/更新热力图
  useEffect(() => {
    const el = heatmapRef.current;
    if (!el) return;

    if (heatmapChart.current) heatmapChart.current.dispose();
    const chart = echarts.init(el);
    heatmapChart.current = chart;

    const routes = ['国内', '海外A-香港中转', '海外B-直飞', '海外C-快递直达'];
    const milestoneLabels = MILESTONES.map(m => m.label);

    const option: echarts.EChartsOption = {
      backgroundColor: 'transparent',
      tooltip: {
        position: 'top',
        backgroundColor: '#1e293b',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        formatter: (params: any) => {
          const val = params.data[2];
          return `<div style="font-weight:600;margin-bottom:4px">${routes[params.data[0]]} · ${milestoneLabels[params.data[1]]}</div>
                  <div>平均延误: <span style="font-weight:700;color:${val > 10 ? '#ef4444' : val > 0 ? '#f59e0b' : '#10b981'}">${val}h</span></div>`;
        },
      },
      grid: { top: 10, right: 20, bottom: 30, left: 80 },
      xAxis: {
        type: 'category',
        data: routes,
        axisLine: { lineStyle: { color: 'rgba(100,116,139,0.2)' } },
        axisLabel: { color: '#94a3b8', fontSize: 11 },
        splitArea: { show: false },
      },
      yAxis: {
        type: 'category',
        data: milestoneLabels,
        axisLine: { lineStyle: { color: 'rgba(100,116,139,0.2)' } },
        axisLabel: { color: '#94a3b8', fontSize: 11 },
        splitArea: { show: false },
      },
      visualMap: {
        min: 0,
        max: 50,
        calculable: false,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        itemWidth: 12,
        itemHeight: 80,
        textStyle: { color: '#64748b', fontSize: 10 },
        inRange: {
          color: ['#10b981', '#f59e0b', '#ef4444'],
        },
      },
      series: [{
        name: '平均延误',
        type: 'heatmap',
        data: heatmapData,
        label: {
          show: true,
          fontSize: 11,
          color: '#fff',
          formatter: (p: any) => p.data[2] > 0 ? `${p.data[2]}h` : '-',
        },
        itemStyle: {
          borderRadius: 4,
          borderColor: 'rgba(255,255,255,0.04)',
          borderWidth: 1,
        },
        emphasis: {
          itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)' },
        },
      }],
    };

    chart.setOption(option);
    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [heatmapData]);

  // ==================== 第三层：明细卡片（按线路切换）==================== */
  // 全部线路 → 显示里程碑级聚合卡片；具体线路 → 显示该线路原子节点卡片
  const detailCards = useMemo(() => {
    if (activeRoute === 'all') {
      const msStats = generateMilestoneStats(filteredOrders).filter(s => s.milestoneId !== 'all');
      return {
        type: 'milestone' as const,
        data: msStats.map(s => ({
          nodeId: s.milestoneId,
          nodeName: s.milestoneName,
          nodeNameEn: MILESTONES.find(m => m.id === s.milestoneId)?.labelEn || '',
          milestone: s.milestoneId,
          slaHours: s.slaHours,
          totalOrders: s.totalOrders,
          overdueOrders: s.overdueOrders,
          overdueRate: s.overdueRate,
          avgDelayHours: s.avgDelayHours,
          onTimeRate: s.onTimeRate,
        })),
      };
    }
    const nodeStats = generateNodeStats(filteredOrders, activeRoute);
    return {
      type: 'node' as const,
      data: nodeStats,
    };
  }, [filteredOrders, activeRoute]);

  const routeTabs: { key: RouteCategory | 'all'; label: string }[] = [
    { key: 'all', label: '全部线路' },
    { key: 'dom', label: '国内' },
    { key: 'a', label: '海外A' },
    { key: 'b', label: '海外B' },
    { key: 'c', label: '海外C' },
  ];

  // 线路柱状图 Tooltip
  const RouteTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload) return null;
    const data = routeChartData.find(d => d.name === label);
    return (
      <div className="glass-tooltip" style={{ pointerEvents: 'none' }}>
        <div className="font-semibold mb-1 text-white">{label}</div>
        {payload.map((p: any, i: number) => (
          <div key={i} className="flex items-center justify-between gap-4 text-sm">
            <span style={{ color: '#94a3b8' }}>{p.name}</span>
            <span className="font-mono-data text-white">{p.value}h</span>
          </div>
        ))}
        {data && (
          <div className="mt-1 pt-1" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <div className="flex items-center gap-3">
              <span style={{ color: '#94a3b8', fontSize: '11px' }}>准时率: <span className="font-mono-data font-semibold" style={{ color: data.准时率 >= 90 ? '#34d399' : '#fbbf24' }}>{data.准时率}%</span></span>
              <span style={{ color: '#94a3b8', fontSize: '11px' }}>订单: <span className="font-mono-data text-white">{data.订单数}</span></span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div ref={contentRef} className="space-y-4">
      {/* Header */}
      <div className="tl-anim flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">环节时效看板</h2>
          <p className="text-sm text-slate-400 mt-1">跨线路时效对比分析与瓶颈诊断</p>
        </div>
        <div className="flex items-center gap-3">
          {/* 订单类型筛选 */}
          <div className="flex gap-1">
            {(['全部', 'AOG', '常规'] as const).map(f => (
              <button key={f} onClick={() => setUrgencyFilter(f)}
                className="px-3 py-1 rounded text-xs transition-all"
                style={{ background: urgencyFilter === f ? 'rgba(139,92,246,0.15)' : 'transparent', color: urgencyFilter === f ? '#a78bfa' : '#64748b', border: urgencyFilter === f ? '1px solid rgba(139,92,246,0.3)' : '1px solid transparent' }}>{f}</button>
            ))}
          </div>
          {/* 时间范围 */}
          <div className="flex gap-1">
            {([{k:'today',l:'日'},{k:'week',l:'周'},{k:'month',l:'月'},{k:'quarter',l:'季'}] as const).map(({k,l}) => (
              <button key={k} onClick={() => setTimeRange(k)}
                className="px-2.5 py-1 rounded text-xs transition-all"
                style={{ background: timeRange === k ? 'rgba(59,130,246,0.15)' : 'transparent', color: timeRange === k ? '#60a5fa' : '#64748b', border: timeRange === k ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent' }}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      {/* ==================== 第一层：线路全链路时效对比 ==================== */}
      <div className="tl-anim glass-panel p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-white">线路全链路时效对比</h3>
          <span className="text-xs text-slate-500">标准 vs 实际 vs 延误</span>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={routeChartData} barGap={2} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
            <YAxis stroke="#64748b" tick={{ fontSize: 10, fontFamily: 'Roboto Mono' }} axisLine={false} tickLine={false} unit="h" />
            <ReTooltip content={<RouteTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
            <Bar dataKey="标准时长" fill="#475569" radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="实际平均" radius={[4, 4, 0, 0]} maxBarSize={28}>
              {routeChartData.map((d, i) => <Cell key={i} fill={d.准时率 >= 90 ? '#3b82f6' : d.准时率 >= 75 ? '#f59e0b' : '#ef4444'} />)}
            </Bar>
            <Bar dataKey="平均延误" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={28} fillOpacity={0.7} />
          </BarChart>
        </ResponsiveContainer>
        <div className="flex items-center justify-center gap-6 mt-2">
          {[{ c: '#475569', l: '标准时长' }, { c: '#3b82f6', l: '实际平均' }, { c: '#ef4444', l: '平均延误' }].map(i => (
            <div key={i.l} className="flex items-center gap-1.5"><div className="w-3 h-2 rounded" style={{ background: i.c }} /><span className="text-xs text-slate-400">{i.l}</span></div>
          ))}
        </div>
      </div>

      {/* ==================== 第二层：里程碑 × 线路 延迟热力图 ==================== */}
      <div className="tl-anim glass-panel p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-white">里程碑延迟热力图</h3>
          <span className="text-xs text-slate-500">线路 × 里程碑 · 平均延误小时数</span>
        </div>
        <div ref={heatmapRef} style={{ width: '100%', height: 280 }} />
      </div>

      {/* ==================== 第三层：原子节点明细（按线路切换）==================== */}
      <div className="tl-anim glass-panel p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-white">原子节点时效明细</h3>
            <span className="text-xs text-slate-500">按线路筛选查看各环节详细指标</span>
          </div>
          <div className="flex gap-1">
            {routeTabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveRoute(tab.key)}
                className="px-3 py-1 rounded text-xs transition-all"
                style={{
                  background: activeRoute === tab.key ? 'rgba(59,130,246,0.15)' : 'transparent',
                  color: activeRoute === tab.key ? '#60a5fa' : '#64748b',
                  border: activeRoute === tab.key ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent',
                }}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {detailCards.data.map((stat: any) => {
            const healthColor = stat.overdueOrders > 0 ? '#ef4444' : '#10b981';
            return (
              <div key={stat.nodeId} className="p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-white">{stat.nodeName}</span>
                  <span className="text-[9px] px-1 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.05)', color: '#64748b' }}>{stat.nodeNameEn}</span>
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
    </div>
  );
};
