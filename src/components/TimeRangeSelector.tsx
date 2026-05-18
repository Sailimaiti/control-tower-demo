import React from 'react';
import { useDashboard } from '@/context/DashboardContext';

const RANGES = ['日', '周', '月', '年'] as const;

export const TimeRangeSelector: React.FC = () => {
  const { state, setTimeRange } = useDashboard();
  return (
    <div className="flex gap-1">
      {RANGES.map(r => (
        <button
          key={r}
          onClick={() => setTimeRange(r)}
          className="px-3 py-1 rounded text-xs transition-all"
          style={{
            background: state.timeRange === r ? 'rgba(59,130,246,0.15)' : 'transparent',
            color: state.timeRange === r ? '#60a5fa' : '#64748b',
            border: state.timeRange === r ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent',
          }}
        >
          {r}
        </button>
      ))}
    </div>
  );
};
