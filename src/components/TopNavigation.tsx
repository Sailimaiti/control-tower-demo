import React, { useState, useEffect } from 'react';
import { ShieldAlert, ExternalLink } from 'lucide-react';
import { useDashboard } from '@/context/DashboardContext';
import { NAV_TABS } from '@/data/mockData';
import type { TabId } from '@/types';

export const TopNavigation: React.FC = () => {
  const { state, setActiveTab, toggleAOGMode, setView } = useDashboard();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const timeStr = time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const dateStr = time.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6"
      style={{
        height: '56px',
        background: 'rgba(17, 24, 39, 0.95)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid #1e293b',
      }}
    >
      {/* Left: Logo */}
      <div className="flex items-center gap-3">
        <div
          className="w-8 h-8 rounded flex items-center justify-center text-white font-bold text-xs"
          style={{ background: '#e60012' }}
        >
          SF
        </div>
        <div>
          <h1 className="text-sm font-bold text-white leading-tight">海外航材采购物流智能控制塔</h1>
          <p className="text-[10px] text-slate-400 leading-tight">厦门太古飞机工程有限公司</p>
        </div>
      </div>

      {/* Center: Navigation */}
      <nav className="flex items-center gap-1">
        {NAV_TABS.map(tab => (
          <button
            key={tab.id}
            className={`nav-tab ${state.activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id as TabId)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Right: Clock, AOG, Carrier Entry */}
      <div className="flex items-center gap-4">
        {/* AOG Toggle */}
        <button
          onClick={toggleAOGMode}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md transition-all duration-300"
          style={{
            background: state.aogMode ? 'rgba(255, 42, 85, 0.2)' : 'rgba(255, 42, 85, 0.08)',
            border: `1px solid ${state.aogMode ? 'rgba(255, 42, 85, 0.5)' : 'rgba(255, 42, 85, 0.2)'}`,
          }}
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: '#ef4444' }} />
            <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: '#ef4444' }} />
          </span>
          <ShieldAlert className="w-3.5 h-3.5" style={{ color: '#ef4444' }} />
          <span className="font-medium text-[12px]" style={{ color: '#ef4444' }}>AOG应急</span>
        </button>

        {/* Carrier Entry */}
        <button
          onClick={() => setView('carrier-portal')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all text-[12px] font-medium"
          style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)', color: '#60a5fa' }}
        >
          <ExternalLink className="w-3 h-3" />
          货代入口
        </button>

        {/* Clock */}
        <div className="text-right">
          <div className="font-mono-data font-semibold text-[13px] text-white tracking-wide">
            {timeStr}
          </div>
          <div className="font-mono-data text-[10px] text-slate-400">{dateStr}</div>
        </div>

        <span className="px-2 py-1 rounded text-[10px]" style={{ background: 'rgba(56,189,248,0.1)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.2)' }}>
          Demo模式
        </span>
      </div>
    </header>
  );
};
