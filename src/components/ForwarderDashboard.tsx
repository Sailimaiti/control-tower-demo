import React, { useMemo, useState, useRef, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, Filter, AlertTriangle, BarChart3, Target, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import * as echarts from 'echarts';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip, Legend, ResponsiveContainer, Cell, ReferenceLine } from 'recharts';
import { type Forwarder, type Order } from '@/types';
import { CARRIERS, ORDERS } from '@/data/mockData';

/* ================================================================
   类型与配置
   ================================================================ */
interface KpiConfig {
  key: string;
  label: string;
  enLabel: string;
  unit: string;
  target: string;
  isLowerBetter: boolean;
  threshold: number;
}

const KPI_CONFIG: KpiConfig[] = [
  { key: 'avgPickupHours', label: '平均提货时效', enLabel: 'Pickup Time', unit: 'h', target: '≤4h', isLowerBetter: true, threshold: 4 },
  { key: 'onTimeRate', label: '平均准时交付率', enLabel: 'On-Time Rate', unit: '%', target: '≥85%', isLowerBetter: false, threshold: 85 },
  { key: 'uploadRate', label: '数据上传率', enLabel: 'Data Upload', unit: '%', target: '≥90%', isLowerBetter: false, threshold: 90 },
  { key: 'avgOperationHours', label: '平均操作时效', enLabel: 'Operation Time', unit: 'h', target: '≤4h', isLowerBetter: true, threshold: 4 },
  { key: 'delayRatio', label: '延误订单占比', enLabel: 'Delay Ratio', unit: '%', target: '≤5%', isLowerBetter: true, threshold: 5 },
];

/** 上季基准（Demo 固定值） */
const LAST_QUARTER_KPI: Record<string, number> = {
  avgPickupHours: 3.5,
  onTimeRate: 86.8,
  uploadRate: 92.0,
  avgOperationHours: 4.5,
  delayRatio: 12.0,
};

/** 雷达图 —— 原始值视图维度 */
const RADAR_INDICATORS_RAW = [
  { name: '提货时效', max: 6, min: 0, unit: 'h', key: 'avgPickupHours', isLowerBetter: true, target: 4 },
  { name: '准时交付率', max: 100, min: 70, unit: '%', key: 'onTimeRate', isLowerBetter: false, target: 85 },
  { name: '数据上传率', max: 100, min: 70, unit: '%', key: 'uploadRate', isLowerBetter: false, target: 90 },
  { name: '操作时效', max: 8, min: 0, unit: 'h', key: 'avgOperationHours', isLowerBetter: true, target: 4 },
  { name: '延误占比', max: 30, min: 0, unit: '%', key: 'delayRatio', isLowerBetter: true, target: 5 },
];

/** 雷达图 —— 得分视图维度（归一化 0-100） */
const RADAR_INDICATORS_SCORE = [
  { name: '提货时效', max: 100, min: 0, unit: '分', key: 'pickupTimeliness' },
  { name: '准时交付率', max: 100, min: 0, unit: '分', key: 'deliveryTimeliness' },
  { name: '数据上传率', max: 100, min: 0, unit: '分', key: 'uploadRate' },
  { name: '操作时效', max: 100, min: 0, unit: '分', key: 'airportOpTimeliness' },
  { name: '延误占比', max: 100, min: 0, unit: '分', key: 'delayRatio' },
];

/* ================================================================
   辅助函数
   ================================================================ */
function getKpiValue(carriers: Forwarder[], key: string): number {
  if (carriers.length === 0) return 0;
  return carriers.reduce((acc, c) => acc + (c as unknown as Record<string, number>)[key], 0) / carriers.length;
}

function getStatus(value: number, config: KpiConfig): 'success' | 'warning' {
  if (config.isLowerBetter) {
    return value <= config.threshold ? 'success' : 'warning';
  }
  return value >= config.threshold ? 'success' : 'warning';
}

function getTrend(current: number, last: number, isLowerBetter: boolean): { value: number; isPositive: boolean } {
  const diff = current - last;
  const percentChange = last !== 0 ? (diff / last) * 100 : 0;
  const isPositive = isLowerBetter ? diff < 0 : diff > 0;
  return { value: Math.abs(percentChange), isPositive };
}

/** 简易状态徽章 */
const StatusDot: React.FC<{ status: Order['status'] }> = ({ status }) => {
  const map: Record<string, { text: string; cls: string }> = {
    normal: { text: '正常', cls: 'bg-green-100 text-green-400' },
    warning: { text: '预警', cls: 'bg-yellow-500/20 text-yellow-400' },
    overdue: { text: '超时', cls: 'bg-red-100 text-red-400' },
    completed: { text: '完成', cls: 'bg-blue-100 text-blue-400' },
  };
  const s = map[status] || { text: status, cls: 'bg-slate-700/30 text-slate-400' };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.cls}`}>{s.text}</span>;
};

/* ================================================================
   子组件 —— KPI 卡片
   ================================================================ */
const KpiCard: React.FC<{ config: KpiConfig; value: number; lastValue: number }> = ({ config, value, lastValue }) => {
  const status = getStatus(value, config);
  const trend = getTrend(value, lastValue, config.isLowerBetter);

  return (
    <div className="glass-panel p-4 hover:border-slate-500/40 transition-colors">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-bold text-white">{config.label}</h3>
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
          status === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'
        }`}>
          {status === 'success' ? '达标' : '警告'}
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-2">{config.enLabel}</p>
      <div className="flex items-baseline gap-1 mb-2">
        <span className="text-2xl font-bold text-white">{value.toFixed(1)}</span>
        <span className="text-sm text-slate-400">{config.unit}</span>
      </div>
      <div className="flex items-center gap-3 text-xs">
        <div className="flex items-center gap-1">
          {trend.isPositive ? (
            <ArrowUpRight className="w-3.5 h-3.5 text-green-400" />
          ) : (
            <ArrowDownRight className="w-3.5 h-3.5 text-red-400" />
          )}
          <span className={trend.isPositive ? 'text-green-400' : 'text-red-400'}>
            {trend.value.toFixed(1)}%
          </span>
        </div>
        <span className="text-slate-500">环比上季</span>
      </div>
      <div className="mt-2 text-xs text-slate-500">
        目标: <span className="text-slate-400">{config.target}</span>
      </div>
    </div>
  );
};

/* ================================================================
   子组件 —— 分组柱状图（5 项指标双 Y 轴）
   ================================================================ */
const GroupedBarChart: React.FC<{ forwarders: Forwarder[] }> = ({ forwarders }) => {
  const chartData = useMemo(() => {
    return forwarders.map(f => ({
      name: f.name,
      '提货时效(h)': f.avgPickupHours,
      '准时交付率(%)': f.onTimeRate,
      '数据上传率(%)': f.uploadRate,
      '操作时效(h)': f.avgOperationHours,
      '延误占比(%)': f.delayRatio,
    }));
  }, [forwarders]);

  return (
    <div className="glass-panel p-4">
      <h3 className="text-base font-bold text-white mb-1">货代商核心指标对比</h3>
      <p className="text-xs text-slate-500 mb-3">5项核心指标原始值横向对比（左侧Y轴：小时，右侧Y轴：百分比）</p>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 50 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" height={60} interval={0} />
          <YAxis yAxisId="left" tick={{ fontSize: 11 }} label={{ value: '小时(h)', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }} />
          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} domain={[0, 100]} label={{ value: '百分比(%)', angle: 90, position: 'insideRight', style: { fontSize: 11 } }} />
          <ReTooltip contentStyle={{ fontSize: 12 }} formatter={(value: number, name: string) => [value.toFixed(1), name]} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar yAxisId="left" dataKey="提货时效(h)" fill="#3b82f6" radius={[2, 2, 0, 0]} barSize={10} />
          <Bar yAxisId="right" dataKey="准时交付率(%)" fill="#22c55e" radius={[2, 2, 0, 0]} barSize={10} />
          <Bar yAxisId="right" dataKey="数据上传率(%)" fill="#8b5cf6" radius={[2, 2, 0, 0]} barSize={10} />
          <Bar yAxisId="left" dataKey="操作时效(h)" fill="#f59e0b" radius={[2, 2, 0, 0]} barSize={10} />
          <Bar yAxisId="right" dataKey="延误占比(%)" fill="#ef4444" radius={[2, 2, 0, 0]} barSize={10} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

/* ================================================================
   子组件 —— 雷达图（多单位混合刻度 / 得分视图可切换）
   ================================================================ */
const ForwarderRadarChart: React.FC<{ forwarders: Forwarder[]; forceScoreView?: boolean }> = ({ forwarders, forceScoreView }) => {
  const [internalShowScore, setInternalShowScore] = useState(false);
  const isScore = forceScoreView !== undefined ? forceScoreView : internalShowScore;
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  const indicators = isScore ? RADAR_INDICATORS_SCORE : RADAR_INDICATORS_RAW;

  useEffect(() => {
    if (!chartRef.current) return;
    if (chartInstance.current) chartInstance.current.dispose();

    const chart = echarts.init(chartRef.current);
    chartInstance.current = chart;

    const palette = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

    const series = forwarders.map((f, idx) => {
      const color = palette[idx % palette.length];
      const dataValues = isScore
        ? [f.pickupTimeliness, f.deliveryTimeliness, f.uploadRate, f.airportOpTimeliness, Math.max(0, 100 - f.delayRatio * 2)]
        : [f.avgPickupHours, f.onTimeRate, f.uploadRate, f.avgOperationHours, f.delayRatio];

      return {
        name: f.name,
        type: 'radar' as const,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 2, color },
        itemStyle: { color },
        areaStyle: { opacity: 0.08, color },
        data: [{ value: dataValues, name: f.name }],
      };
    });

    const option: echarts.EChartsOption = {
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const data = params.value;
          let html = `<div style="font-weight:bold;margin-bottom:6px;font-size:13px">${params.name}</div>`;
          indicators.forEach((ind, i) => {
            const val = data[i];
            let isGood = false;
            if (!isScore && 'isLowerBetter' in ind) {
              const rawInd = ind as typeof RADAR_INDICATORS_RAW[0];
              isGood = rawInd.isLowerBetter ? val <= rawInd.target : val >= rawInd.target;
            } else {
              isGood = val >= 80;
            }
            const color = isGood ? '#22c55e' : '#ef4444';
            html += `<div style="display:flex;justify-content:space-between;gap:16px;margin:2px 0">
              <span style="color:#6b7280">${ind.name}</span>
              <span style="color:${color};font-weight:500">${val.toFixed(1)}${ind.unit}</span>
            </div>`;
          });
          return html;
        },
      },
      legend: {
        bottom: 0,
        textStyle: { fontSize: 11 },
        itemWidth: 14,
        itemHeight: 10,
        type: 'scroll' as const,
      },
      radar: {
        indicator: indicators.map(ind => ({
          name: `${ind.name}\n(${ind.unit})`,
          max: ind.max,
          min: ind.min,
        })),
        radius: '60%',
        splitNumber: 4,
        axisName: {
          color: '#6b7280',
          fontSize: 11,
          lineHeight: 16,
        },
        splitArea: {
          areaStyle: {
            color: ['rgba(59,130,246,0.02)', 'rgba(59,130,246,0.05)', 'rgba(59,130,246,0.02)', 'rgba(59,130,246,0.05)'],
          },
        },
        splitLine: { lineStyle: { color: '#e5e7eb' } },
        axisLine: { lineStyle: { color: '#e5e7eb' } },
      },
      series,
    };

    chart.setOption(option);

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
      chartInstance.current = null;
    };
  }, [forwarders, isScore, indicators]);

  return (
    <div className="glass-panel p-4">
      <div className="flex items-center justify-between mb-1 flex-wrap gap-2">
        <div>
          <h3 className="text-base font-bold text-white">多维度综合评估</h3>
          <p className="text-xs text-slate-500">
            {isScore ? '基于5项核心指标归一化得分' : '基于5项核心指标原始业务值（多单位混合刻度）'}
          </p>
        </div>
        {forceScoreView === undefined && (
          <button
            onClick={() => setInternalShowScore(!internalShowScore)}
            className="px-3 py-1 text-xs rounded border border-slate-600/40 hover:bg-slate-800/50 transition-colors flex items-center gap-1"
          >
            <Target className="w-3 h-3" />
            {isScore ? '切换为原始值视图' : '切换为得分视图'}
          </button>
        )}
      </div>
      <div ref={chartRef} style={{ height: 340 }} />
    </div>
  );
};

/* ================================================================
   子组件 —— 综合对比表格（含统计行 + 最优值高亮）
   ================================================================ */
const ComparisonTable: React.FC<{ forwarders: Forwarder[] }> = ({ forwarders }) => {
  const bestValues = useMemo(() => {
    const result: Record<string, number> = {};
    KPI_CONFIG.forEach(kpi => {
      const values = forwarders.map(f => (f as unknown as Record<string, number>)[kpi.key]);
      result[kpi.key] = kpi.isLowerBetter ? Math.min(...values) : Math.max(...values);
    });
    result['compositeScore'] = Math.max(...forwarders.map(f => f.compositeScore));
    return result;
  }, [forwarders]);

  const stats = useMemo(() => {
    const result: Record<string, { avg: number; best: number; passRate: number }> = {};
    KPI_CONFIG.forEach(kpi => {
      const values = forwarders.map(f => (f as unknown as Record<string, number>)[kpi.key]);
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      const best = kpi.isLowerBetter ? Math.min(...values) : Math.max(...values);
      const passCount = values.filter((v: number) => {
        return kpi.isLowerBetter ? v <= kpi.threshold : v >= kpi.threshold;
      }).length;
      result[kpi.key] = { avg, best, passRate: (passCount / values.length) * 100 };
    });
    return result;
  }, [forwarders]);

  return (
    <div className="glass-panel p-4">
      <h3 className="text-base font-bold text-white mb-1">综合对比分析</h3>
      <p className="text-xs text-slate-500 mb-3">货代商5项核心指标详细对比（最优值金色高亮🥇）</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-800/50">
              <th className="px-3 py-2.5 text-left font-semibold text-slate-400 text-xs">货代商</th>
              {KPI_CONFIG.map(kpi => (
                <th key={kpi.key} className="px-3 py-2.5 text-center font-semibold text-slate-400 text-xs whitespace-nowrap">
                  {kpi.label}<span className="text-slate-500">({kpi.unit})</span>
                </th>
              ))}
              <th className="px-3 py-2.5 text-center font-semibold text-slate-400 text-xs">综合评分</th>
            </tr>
          </thead>
          <tbody>
            {forwarders.map(f => (
              <tr key={f.id} className="border-t border-slate-700/30 hover:bg-slate-800/50 transition-colors">
                <td className="px-3 py-2 font-medium text-white text-xs whitespace-nowrap">{f.name}</td>
                {KPI_CONFIG.map(kpi => {
                  const val = (f as unknown as Record<string, number>)[kpi.key];
                  const isBest = Math.abs(val - bestValues[kpi.key]) < 0.01;
                  const isPass = kpi.isLowerBetter ? val <= kpi.threshold : val >= kpi.threshold;
                  return (
                    <td key={kpi.key} className="px-3 py-2 text-center text-xs">
                      <span className={`inline-block px-1.5 py-0.5 rounded ${isBest ? 'bg-yellow-500/20 text-yellow-400 font-semibold' : ''} ${!isBest && isPass ? 'text-green-400' : ''} ${!isPass ? 'text-red-400' : ''}`}>
                        {val.toFixed(1)}{isBest ? '🥇' : ''}
                      </span>
                    </td>
                  );
                })}
                <td className="px-3 py-2 text-center font-bold text-xs">{f.compositeScore.toFixed(1)}</td>
              </tr>
            ))}
            {/* 统计行 */}
            <tr className="border-t-2 border-slate-600/40 bg-slate-800/50 font-medium">
              <td className="px-3 py-2 text-slate-400 text-xs">均值</td>
              {KPI_CONFIG.map(kpi => (
                <td key={kpi.key} className="px-3 py-2 text-center text-slate-400 text-xs">{stats[kpi.key]?.avg.toFixed(1)}</td>
              ))}
              <td className="px-3 py-2 text-center text-slate-400 text-xs">
                {(forwarders.reduce((a, f) => a + f.compositeScore, 0) / (forwarders.length || 1)).toFixed(1)}
              </td>
            </tr>
            <tr className="bg-slate-800/50 font-medium">
              <td className="px-3 py-2 text-slate-400 text-xs">最优值</td>
              {KPI_CONFIG.map(kpi => (
                <td key={kpi.key} className="px-3 py-2 text-center text-yellow-400 text-xs">
                  {stats[kpi.key]?.best.toFixed(1)}🥇
                </td>
              ))}
              <td className="px-3 py-2 text-center text-yellow-400 text-xs">
                {forwarders.length > 0 ? Math.max(...forwarders.map(f => f.compositeScore)).toFixed(1) : '-'}🥇
              </td>
            </tr>
            <tr className="bg-slate-800/50 font-medium">
              <td className="px-3 py-2 text-slate-400 text-xs">达标率</td>
              {KPI_CONFIG.map(kpi => (
                <td key={kpi.key} className="px-3 py-2 text-center text-slate-400 text-xs">
                  {stats[kpi.key]?.passRate.toFixed(0)}%
                </td>
              ))}
              <td className="px-3 py-2 text-center text-slate-500 text-xs">-</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ================================================================
   子组件 —— 单指标对比柱状图（可切换指标）
   ================================================================ */
const SingleMetricBarChart: React.FC<{ forwarders: Forwarder[] }> = ({ forwarders }) => {
  const [selectedMetric, setSelectedMetric] = useState<string>(KPI_CONFIG[0].key);
  const config = KPI_CONFIG.find(k => k.key === selectedMetric)!;

  const chartData = forwarders.map(f => ({
    name: f.name,
    value: (f as unknown as Record<string, number>)[config.key],
    isPass: config.isLowerBetter
      ? (f as unknown as Record<string, number>)[config.key] <= config.threshold
      : (f as unknown as Record<string, number>)[config.key] >= config.threshold,
  }));

  return (
    <div className="glass-panel p-4">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div>
          <h3 className="text-base font-bold text-white">单指标对比分析</h3>
          <p className="text-xs text-slate-500">各货代商在同一指标下的表现对比（绿色=达标，红色=未达标）</p>
        </div>
        <div className="flex gap-1 flex-wrap justify-end">
          {KPI_CONFIG.map(kpi => (
            <button
              key={kpi.key}
              onClick={() => setSelectedMetric(kpi.key)}
              className={`px-2 py-1 text-xs rounded transition-colors ${
                selectedMetric === kpi.key ? 'bg-blue-500/100 text-white' : 'bg-slate-700/30 text-slate-400 hover:bg-slate-600/40'
              }`}
            >
              {kpi.label}
            </button>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} interval={0} />
          <YAxis tick={{ fontSize: 11 }} label={{ value: config.unit, angle: -90, position: 'insideLeft', style: { fontSize: 11 } }} />
          <ReTooltip contentStyle={{ fontSize: 12 }} formatter={(value: number) => [`${value.toFixed(1)}${config.unit}`, config.label]} />
          <ReferenceLine
            y={config.threshold}
            stroke={config.isLowerBetter ? '#ef4444' : '#22c55e'}
            strokeDasharray="5 5"
            label={{
              value: `目标: ${config.target}`,
              position: 'insideTopRight',
              style: { fontSize: 10, fill: config.isLowerBetter ? '#ef4444' : '#22c55e' },
            }}
          />
          <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={28}>
            {chartData.map((entry, index) => (
              <Cell key={index} fill={entry.isPass ? '#22c55e' : '#ef4444'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};


/* ================================================================
   主组件 —— ForwarderDashboard
   ================================================================ */
export const ForwarderDashboard: React.FC<{ onSelectOrder: (id: string) => void }> = ({ onSelectOrder }) => {
  const [typeFilter, setTypeFilter] = useState<'all' | '海外' | '香港'>('all');
  const [sortBy, setSortBy] = useState<'composite' | 'ontime' | 'delay'>('composite');

  const filteredCarriers = useMemo(() => {
    let result = typeFilter === 'all' ? CARRIERS : CARRIERS.filter(c => c.type === typeFilter);
    return [...result].sort((a, b) => {
      if (sortBy === 'composite') return b.compositeScore - a.compositeScore;
      if (sortBy === 'ontime') return b.onTimeRate - a.onTimeRate;
      return b.delayRatio - a.delayRatio;
    });
  }, [typeFilter, sortBy]);

  /* KPI 数据 */
  const kpiValues = useMemo(() => {
    return KPI_CONFIG.map(kpi => ({
      config: kpi,
      value: getKpiValue(filteredCarriers, kpi.key),
      lastValue: LAST_QUARTER_KPI[kpi.key],
    }));
  }, [filteredCarriers]);

  /* 延误订单 */
  const delayedOrders = useMemo(() => {
    return ORDERS.filter(o => {
      const isDelayed = o.status === 'overdue' || o.status === 'warning';
      return isDelayed;
    }).slice(0, 5);
  }, []);

  return (
    <div className="space-y-5 p-4">
      {/* ========== 头部筛选 ========== */}
      <div className="glass-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">货代履约监控</h2>
            <p className="text-sm text-slate-400">实时监控各货代商核心履约指标</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-slate-500" />
              <span className="text-sm text-slate-400">筛选:</span>
              <select
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value as 'all' | '海外' | '香港')}
                className="text-sm border border-slate-600/40 rounded-md px-2 py-1 transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">全部货代</option>
                <option value="海外">海外货代</option>
                <option value="香港">香港货代</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-slate-500" />
              <span className="text-sm text-slate-400">排序:</span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as 'composite' | 'ontime' | 'delay')}
                className="text-sm border border-slate-600/40 rounded-md px-2 py-1 transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="composite">综合评分</option>
                <option value="ontime">准时率</option>
                <option value="delay">延误率</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ========== KPI 仪表盘（5 张卡片）========== */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiValues.map(kpi => (
          <KpiCard
            key={kpi.config.key}
            config={kpi.config}
            value={kpi.value}
            lastValue={kpi.lastValue}
          />
        ))}
      </div>


      {/* ========== 分组柱状图 ========== */}
      <GroupedBarChart forwarders={filteredCarriers} />

      {/* ========== 雷达图 + 排名 ========== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <ForwarderRadarChart forwarders={filteredCarriers} />
        </div>
        <div className="space-y-4">
          {/* 货代综合排名 */}
          <div className="glass-panel p-4">
            <h3 className="text-base font-bold text-white mb-3">货代综合排名</h3>
            <div className="space-y-2">
              {filteredCarriers.slice(0, 5).map((f, idx) => (
                <div key={f.id} className="flex items-center justify-between p-2 rounded hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                      idx === 0 ? 'bg-yellow-500/20 text-yellow-400' :
                      idx === 1 ? 'bg-slate-700/30 text-slate-400' :
                      idx === 2 ? 'bg-orange-100 text-orange-400' :
                      'bg-slate-800/50 text-slate-500'
                    }`}>
                      {idx + 1}
                    </span>
                    <span className="text-sm font-medium text-white truncate max-w-[140px]">{f.name}</span>
                  </div>
                  <span className="text-sm font-bold text-blue-400">{f.compositeScore.toFixed(1)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ========== 综合对比分析 ========== */}
      <div className="space-y-4">
        <ComparisonTable forwarders={filteredCarriers} />
        <div>
          <SingleMetricBarChart forwarders={filteredCarriers} />
        </div>
      </div>

      {/* ========== 货代详情表格 + 延误订单 ========== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 货代详情 */}
        <div className="lg:col-span-2 glass-panel p-4">
          <h3 className="text-base font-bold text-white mb-3">货代详情与排名</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-800/50 text-xs">
                  <th className="px-3 py-2 text-left font-semibold text-slate-400">排名</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-400">货代商</th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-400">类型</th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-400">综合评分</th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-400">准时率</th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-400">延误率</th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-400">订单量</th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-400">趋势</th>
                </tr>
              </thead>
              <tbody>
                {filteredCarriers.map((f, idx) => (
                  <tr key={f.id} className="border-t border-slate-700/30 hover:bg-slate-800/50 transition-colors">
                    <td className="px-3 py-2">
                      <span className={`inline-flex w-6 h-6 items-center justify-center rounded-full text-xs font-bold ${
                        idx === 0 ? 'bg-yellow-500/20 text-yellow-400' :
                        idx === 1 ? 'bg-slate-700/30 text-slate-400' :
                        idx === 2 ? 'bg-orange-100 text-orange-400' :
                        'bg-slate-800/50 text-slate-500'
                      }`}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-medium text-white">{f.name}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${
                        f.type === '海外' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'
                      }`}>
                        {f.type}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-center font-bold text-blue-400">{f.compositeScore.toFixed(1)}</td>
                    <td className="px-3 py-2 text-center text-green-400">{f.onTimeRate.toFixed(1)}%</td>
                    <td className="px-3 py-2 text-center text-red-400">{f.delayRatio.toFixed(1)}%</td>
                    <td className="px-3 py-2 text-center text-slate-400">{f.totalOrders}</td>
                    <td className="px-3 py-2 text-center">
                      {f.trend === 'up' ? <TrendingUp className="w-4 h-4 text-green-400 inline" /> :
                       f.trend === 'down' ? <TrendingDown className="w-4 h-4 text-red-400 inline" /> :
                       <Minus className="w-4 h-4 text-slate-500 inline" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 延误最严重 Top 订单 */}
        <div className="glass-panel p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-yellow-400" />
            <h3 className="text-base font-bold text-white">延误最严重 Top 订单</h3>
          </div>
          {delayedOrders.length > 0 ? (
            <div className="space-y-2">
              {delayedOrders.map((o, idx) => (
                <div
                  key={o.id}
                  onClick={() => onSelectOrder(o.id)}
                  className="p-3 rounded-lg border border-slate-700/30 hover:border-yellow-300 hover:bg-yellow-500/10 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-white">#{idx + 1} {o.po}</span>
                    <StatusDot status={o.status} />
                  </div>
                  <div className="text-xs text-slate-400 space-y-0.5">
                    <div>{o.forwarder}</div>
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded text-xs bg-red-500/10 text-red-400 font-medium">
                        {o.urgency === 'AOG' ? '急件' : o.urgency}
                      </span>
                      <span>SLA: {o.totalSlaHours}h</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500 text-sm">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>当前筛选条件下无延误订单</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
