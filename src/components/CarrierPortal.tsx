import React, { useState } from 'react';
import { ArrowLeft, Globe, Upload, Package, CheckCircle, TrendingUp, TrendingDown, Minus, FileText, Send } from 'lucide-react';
import { useDashboard } from '@/context/DashboardContext';
import { CARRIERS, ORDERS, NODES } from '@/data/mockData';
import * as echarts from 'echarts';
import { useRef, useEffect } from 'react';

const I18N = {
  zh: {
    title: '货代协同操作台',
    subtitle: 'Forwarder Collaboration Portal',
    back: '返回监控台',
    langSwitch: 'English',
    uploadData: '数据上传',
    uploadDesc: '上传物流轨迹和状态更新',
    uploadBtn: '选择文件上传',
    orderStatus: '在途订单状态更新',
    orderStatusDesc: '更新您负责的在途订单状态',
    myOrders: '我的在途订单',
    performance: '我的绩效看板',
    compositeScore: '综合评分',
    onTimeRate: '准时交付率',
    uploadRate: '数据上传及时率',
    exceptionRate: '异常率',
    totalOrders: '在途订单数',
    delayedOrders: '延误订单数',
    trend: '趋势',
    lastUpdate: '最近更新',
    updateStatus: '更新状态',
    node: '当前节点',
    eta: 'ETA',
    selectNode: '选择节点',
    submit: '提交更新',
    history: '更新历史',
  },
  en: {
    title: 'Forwarder Collaboration Portal',
    subtitle: '货代协同操作台',
    back: 'Back to Dashboard',
    langSwitch: '中文',
    uploadData: 'Data Upload',
    uploadDesc: 'Upload logistics tracking and status updates',
    uploadBtn: 'Select file to upload',
    orderStatus: 'In-Transit Order Status Update',
    orderStatusDesc: 'Update status for orders under your responsibility',
    myOrders: 'My In-Transit Orders',
    performance: 'My Performance Dashboard',
    compositeScore: 'Composite Score',
    onTimeRate: 'On-Time Delivery Rate',
    uploadRate: 'Data Upload Timeliness',
    exceptionRate: 'Exception Rate',
    totalOrders: 'In-Transit Orders',
    delayedOrders: 'Delayed Orders',
    trend: 'Trend',
    lastUpdate: 'Last Update',
    updateStatus: 'Update Status',
    node: 'Current Node',
    eta: 'ETA',
    selectNode: 'Select Node',
    submit: 'Submit Update',
    history: 'Update History',
  },
};

const STATUS_OPTIONS = [
  { value: 'normal', zh: '正常', en: 'Normal', color: '#10b981' },
  { value: 'warning', zh: '预警', en: 'Warning', color: '#f59e0b' },
  { value: 'overdue', zh: '超时', en: 'Overdue', color: '#ef4444' },
];

export const CarrierPortal: React.FC = () => {
  const { state, setView, setCarrierPortalLang } = useDashboard();
  const lang = state.carrierPortalLang;
  const t = I18N[lang];

  // Assume logged-in forwarder is FWD-01 (DHL)
  const myCarrier = CARRIERS[0];
  const myOrders = ORDERS.filter(o => o.forwarder === myCarrier.code && o.node < 10);
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState(1);
  const [selectedStatus, setSelectedStatus] = useState('normal');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const radarRef = useRef<HTMLDivElement>(null);

  // Radar chart
  useEffect(() => {
    if (!radarRef.current) return;
    const chart = echarts.init(radarRef.current);
    const option: echarts.EChartsOption = {
      backgroundColor: 'transparent',
      radar: {
        indicator: [
          { name: lang === 'zh' ? '提货时效' : 'Pickup', max: 100 },
          { name: lang === 'zh' ? '机场操作' : 'Airport Op', max: 100 },
          { name: lang === 'zh' ? '交付时效' : 'Delivery', max: 100 },
          { name: lang === 'zh' ? '准时率' : 'On-Time', max: 100 },
          { name: lang === 'zh' ? '上传率' : 'Upload', max: 100 },
        ],
        shape: 'polygon',
        splitNumber: 4,
        axisName: { color: '#94a3b8', fontSize: 11 },
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.15)' } },
        splitArea: { areaStyle: { color: ['rgba(30,41,59,0.3)', 'rgba(30,41,59,0.5)'] } },
        axisLine: { lineStyle: { color: 'rgba(148,163,184,0.15)' } },
      },
      series: [{
        type: 'radar',
        data: [{
          value: [myCarrier.pickupTimeliness, myCarrier.airportOpTimeliness, myCarrier.deliveryTimeliness, myCarrier.onTimeRate, myCarrier.uploadRate],
          name: myCarrier.name,
          areaStyle: { color: 'rgba(59,130,246,0.2)' },
          lineStyle: { color: '#3b82f6', width: 2 },
          itemStyle: { color: '#3b82f6' },
        }],
      }],
      tooltip: {
        backgroundColor: '#1e293b',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' },
      },
    };
    chart.setOption(option);
    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => { window.removeEventListener('resize', handleResize); chart.dispose(); };
  }, [lang, myCarrier]);

  const handleUpload = () => {
    setIsUploading(true);
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(p => {
        if (p >= 100) { clearInterval(interval); setIsUploading(false); return 100; }
        return p + 10;
      });
    }, 200);
  };

  const TrendIcon = ({ trend }: { trend: string }) => {
    if (trend === 'up') return <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />;
    if (trend === 'down') return <TrendingDown className="w-3.5 h-3.5 text-rose-400" />;
    return <Minus className="w-3.5 h-3.5 text-slate-400" />;
  };

  return (
    <div className="min-h-screen" style={{ background: '#0b1120' }}>
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 sticky top-0 z-50" style={{ background: 'rgba(17,24,39,0.95)', backdropFilter: 'blur(16px)', borderBottom: '1px solid #1e293b' }}>
        <div className="flex items-center gap-3">
          <button onClick={() => setView('main')} className="flex items-center gap-1 px-3 py-1.5 rounded text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-all">
            <ArrowLeft className="w-3.5 h-3.5" /> {t.back}
          </button>
          <div className="w-px h-5 bg-slate-700" />
          <div>
            <h1 className="text-sm font-bold text-white">{t.title}</h1>
            <p className="text-[10px] text-slate-500">{t.subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400">{myCarrier.name}</span>
          <span className="px-2 py-0.5 rounded text-[10px]" style={{ background: 'rgba(59,130,246,0.1)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.2)' }}>
            {myCarrier.code}
          </span>
          <button
            onClick={() => setCarrierPortalLang(lang === 'zh' ? 'en' : 'zh')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs transition-all"
            style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.3)', color: '#a78bfa' }}
          >
            <Globe className="w-3 h-3" />
            {t.langSwitch}
          </button>
        </div>
      </header>

      <main className="px-6 py-4 space-y-4">
        {/* KPI Row */}
        <div className="grid grid-cols-5 gap-3">
          <div className="glass-panel p-4">
            <div className="text-[11px] text-slate-400 mb-1">{t.compositeScore}</div>
            <div className="text-2xl font-bold text-white font-mono-data">{myCarrier.compositeScore}</div>
            <div className="flex items-center gap-1 mt-1"><TrendIcon trend={myCarrier.trend} /><span className="text-[10px] text-slate-500">{t.trend}</span></div>
          </div>
          <div className="glass-panel p-4">
            <div className="text-[11px] text-slate-400 mb-1">{t.onTimeRate}</div>
            <div className="text-2xl font-bold text-emerald-400 font-mono-data">{myCarrier.onTimeRate}%</div>
            <div className="h-1.5 rounded-full mt-2 overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${myCarrier.onTimeRate}%` }} />
            </div>
          </div>
          <div className="glass-panel p-4">
            <div className="text-[11px] text-slate-400 mb-1">{t.uploadRate}</div>
            <div className="text-2xl font-bold text-blue-400 font-mono-data">{myCarrier.uploadRate}%</div>
            <div className="h-1.5 rounded-full mt-2 overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div className="h-full rounded-full bg-blue-500" style={{ width: `${myCarrier.uploadRate}%` }} />
            </div>
          </div>
          <div className="glass-panel p-4">
            <div className="text-[11px] text-slate-400 mb-1">{t.totalOrders}</div>
            <div className="text-2xl font-bold text-white font-mono-data">{myOrders.length}</div>
            <span className="text-[10px] text-slate-500">{t.lastUpdate}: 2026-05-12 15:30</span>
          </div>
          <div className="glass-panel p-4">
            <div className="text-[11px] text-slate-400 mb-1">{t.delayedOrders}</div>
            <div className="text-2xl font-bold text-rose-400 font-mono-data">{myCarrier.delayedOrders}</div>
            <span className="text-[10px] text-rose-400/70">{myCarrier.delayRatio}% {t.exceptionRate}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {/* Radar Chart */}
          <div className="glass-panel p-4 col-span-1">
            <h3 className="text-sm font-bold text-white mb-2">{t.performance}</h3>
            <div ref={radarRef} style={{ height: '280px' }} />
            <div className="grid grid-cols-2 gap-2 mt-2">
              {[
                { label: lang === 'zh' ? '提货时效' : 'Pickup', value: myCarrier.pickupTimeliness, color: '#06b6d4' },
                { label: lang === 'zh' ? '机场操作' : 'Airport', value: myCarrier.airportOpTimeliness, color: '#f59e0b' },
                { label: lang === 'zh' ? '交付时效' : 'Delivery', value: myCarrier.deliveryTimeliness, color: '#10b981' },
                { label: lang === 'zh' ? '准时率' : 'On-Time', value: myCarrier.onTimeRate, color: '#3b82f6' },
                { label: lang === 'zh' ? '上传率' : 'Upload', value: myCarrier.uploadRate, color: '#8b5cf6' },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded" style={{ background: item.color }} />
                  <span className="text-[10px] text-slate-400">{item.label}</span>
                  <span className="text-[10px] font-mono-data text-white ml-auto">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Upload Area */}
          <div className="glass-panel p-4 col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <Upload className="w-4 h-4 text-blue-400" />
              <h3 className="text-sm font-bold text-white">{t.uploadData}</h3>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">{t.uploadDesc}</p>

            <div
              className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all hover:border-blue-500/50 hover:bg-blue-500/5"
              style={{ borderColor: 'rgba(59,130,246,0.2)' }}
              onClick={handleUpload}
            >
              <FileText className="w-8 h-8 mx-auto mb-2" style={{ color: '#475569' }} />
              <p className="text-xs text-slate-400">{t.uploadBtn}</p>
              <p className="text-[10px] text-slate-500 mt-1">CSV / Excel / XML</p>
            </div>

            {isUploading && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                  <span>Uploading...</span>
                  <span className="font-mono-data">{uploadProgress}%</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <div className="h-full rounded-full bg-blue-500 transition-all duration-200" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}

            {uploadProgress === 100 && !isUploading && (
              <div className="mt-3 flex items-center gap-2 text-emerald-400 text-xs">
                <CheckCircle className="w-4 h-4" />
                <span>Upload successful</span>
              </div>
            )}

            {/* Status update */}
            <div className="mt-4 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="flex items-center gap-2 mb-2">
                <Send className="w-3.5 h-3.5 text-emerald-400" />
                <h4 className="text-xs font-semibold text-white">{t.orderStatus}</h4>
              </div>
              <p className="text-[10px] text-slate-400 mb-2">{t.orderStatusDesc}</p>
              <select
                className="w-full px-2 py-1.5 rounded text-xs mb-2"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid #334155', color: '#e2e8f0' }}
                value={selectedOrder || ''}
                onChange={e => setSelectedOrder(e.target.value)}
              >
                <option value="">{lang === 'zh' ? '选择订单' : 'Select Order'}</option>
                {myOrders.map(o => (
                  <option key={o.id} value={o.id}>{o.po} - {o.partName}</option>
                ))}
              </select>
              {selectedOrder && (
                <div className="space-y-2">
                  <select
                    className="w-full px-2 py-1.5 rounded text-xs"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid #334155', color: '#e2e8f0' }}
                    value={selectedNode}
                    onChange={e => setSelectedNode(Number(e.target.value))}
                  >
                    {NODES.slice(0, 9).map((n) => (
                      <option key={n.id} value={n.id}>{n.name}</option>
                    ))}
                  </select>
                  <div className="flex gap-1">
                    {STATUS_OPTIONS.map(s => (
                      <button
                        key={s.value}
                        onClick={() => setSelectedStatus(s.value)}
                        className="flex-1 py-1 rounded text-[10px] font-medium transition-all"
                        style={{
                          background: selectedStatus === s.value ? `${s.color}20` : 'transparent',
                          color: selectedStatus === s.value ? s.color : '#64748b',
                          border: selectedStatus === s.value ? `1px solid ${s.color}50` : '1px solid transparent',
                        }}
                      >
                        {lang === 'zh' ? s.zh : s.en}
                      </button>
                    ))}
                  </div>
                  <button className="w-full py-1.5 rounded text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors">
                    {t.submit}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* My Orders */}
          <div className="glass-panel p-4 col-span-1 flex flex-col">
            <div className="flex items-center gap-2 mb-3">
              <Package className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">{t.myOrders}</h3>
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin space-y-2">
              {myOrders.map(o => {
                const statusColor = o.status === 'overdue' ? '#ef4444' : o.status === 'warning' ? '#f59e0b' : '#10b981';
                return (
                  <div
                    key={o.id}
                    className="p-2.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                    style={{ borderLeft: `2px solid ${statusColor}` }}
                    onClick={() => setSelectedOrder(o.id)}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono-data text-sky-400">{o.po}</span>
                      {o.urgency === 'AOG' && <span className="tag tag-aog">AOG</span>}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 truncate">{o.partName}</div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] text-slate-500">{NODES[o.node - 1]?.name}</span>
                      <span className="text-[10px] font-mono-data" style={{ color: statusColor }}>
                        {o.status === 'overdue' ? '超时' : o.status === 'warning' ? '预警' : '正常'}
                      </span>
                    </div>
                    <div className="text-[9px] text-slate-600 font-mono-data mt-0.5">ETA: {o.eta}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
