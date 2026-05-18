import React, { useRef, useEffect } from 'react';
import * as echarts from 'echarts';
import { ORDERS, getSupplier, NODES } from '@/data/mockData';

// Simplified world GeoJSON (enough for display)
const WORLD_GEO = {"type":"FeatureCollection","features":[{"type":"Feature","properties":{"name":"North America"},"geometry":{"type":"Polygon","coordinates":[[[-170,72],[-60,72],[-60,15],[-105,15],[-140,55],[-170,60],[-170,72]]]}},{"type":"Feature","properties":{"name":"South America"},"geometry":{"type":"Polygon","coordinates":[[[-80,12],[-35,12],[-35,-55],[-75,-55],[-80,12]]]}},{"type":"Feature","properties":{"name":"Europe"},"geometry":{"type":"Polygon","coordinates":[[[-10,71],[40,71],[45,35],[30,35],[10,45],[-10,50],[-10,71]]]}},{"type":"Feature","properties":{"name":"Africa"},"geometry":{"type":"Polygon","coordinates":[[[-17,37],[51,37],[51,-35],[12,-35],[-17,10],[-17,37]]]}},{"type":"Feature","properties":{"name":"Asia"},"geometry":{"type":"Polygon","coordinates":[[[40,70],[180,70],[145,10],[100,5],[78,8],[60,20],[40,35],[40,70]]]}},{"type":"Feature","properties":{"name":"Australia"},"geometry":{"type":"Polygon","coordinates":[[[113,-10],[154,-10],[154,-44],[113,-44],[113,-10]]]}}]};

export const WorldMap: React.FC = () => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const container = chartRef.current;
    if (!container) return;

    chartInstance.current = echarts.init(container);
    echarts.registerMap('world_s', WORLD_GEO as any);

    const supplierCoords: Record<string, [number, number]> = {
      '美国': [-100, 38], '法国': [2.3, 46.8], '德国': [10.4, 51.1],
      '日本': [138.0, 36.0], '新加坡': [103.8, 1.3],
    };

    const routeLines: any[] = [];
    const effectPoints: any[] = [];
    const cityLabels: any[] = [];

    ORDERS.filter(o => o.node >= 1 && o.node <= 10).forEach(order => {
      const supp = getSupplier(order.supplier);
      if (!supp) return;
      const from = supplierCoords[supp.country] || [-100, 38];
      const to: [number, number] = [118.1, 24.5]; // Xiamen
      const isCompleted = order.node >= 10 || order.status === 'completed';
      const isOverdue = order.status === 'overdue';
      const isAOG = order.urgency === 'AOG';

      if (isCompleted) {
        routeLines.push({
          coords: [from, to],
          lineStyle: { color: '#10b981', width: 1.5, opacity: 0.6 },
        });
      } else {
        const progress = Math.max(0.1, Math.min(0.9, order.progress / 100));
        const curLng = from[0] + (to[0] - from[0]) * progress;
        const curLat = from[1] + (to[1] - from[1]) * progress;
        const color = isOverdue ? '#ef4444' : isAOG ? '#c026d3' : '#3b82f6';

        routeLines.push({
          coords: [from, to],
          lineStyle: {
            color,
            width: isAOG ? 2.5 : 1.5,
            opacity: 0.8,
            type: isOverdue ? 'dashed' : 'solid',
          },
        });
        effectPoints.push({
          value: [curLng, curLat],
          itemStyle: { color, borderColor: '#fff', borderWidth: 1 },
          symbolSize: isAOG ? 14 : 10,
          name: order.po,
          orderData: order,
        });
      }
    });

    // Xiamen marker
    cityLabels.push({ value: [118.1, 24.5], itemStyle: { color: '#f59e0b' }, symbolSize: 16, name: '厦门太古' });
    // Supplier cities
    Object.entries(supplierCoords).forEach(([country, coord]) => {
      cityLabels.push({ value: coord, itemStyle: { color: '#64748b' }, symbolSize: 8, name: country });
    });

    const option: echarts.EChartsOption = {
      backgroundColor: 'transparent',
      geo: {
        map: 'world_s',
        roam: true,
        silent: true,
        itemStyle: {
          areaColor: 'rgba(30,41,59,0.5)',
          borderColor: '#334155',
          borderWidth: 0.5,
        },
        emphasis: { disabled: true },
        zoom: 1.2,
        center: [80, 30],
      },
      series: [
        {
          type: 'lines',
          coordinateSystem: 'geo',
          data: routeLines,
          effect: {
            show: true,
            period: 5,
            trailLength: 0.3,
            symbolSize: 3,
            color: '#fff',
          },
          lineStyle: { curveness: 0.2 },
          zlevel: 1,
        },
        {
          type: 'effectScatter',
          coordinateSystem: 'geo',
          data: effectPoints,
          rippleEffect: { brushType: 'stroke', scale: 3, period: 3 },
          label: {
            show: true,
            formatter: '{b}',
            position: 'top',
            fontSize: 9,
            color: '#e2e8f0',
            backgroundColor: 'rgba(11,17,32,0.8)',
            padding: [2, 6],
            borderRadius: 4,
          },
          zlevel: 2,
        },
        {
          type: 'scatter',
          coordinateSystem: 'geo',
          data: cityLabels,
          label: {
            show: true,
            formatter: '{b}',
            position: 'bottom',
            fontSize: 9,
            color: '#94a3b8',
          },
          zlevel: 2,
        },
      ],
      tooltip: {
        trigger: 'item',
        backgroundColor: '#1e293b',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        formatter: (params: any) => {
          const d = params.data?.orderData;
          if (!d) return `<strong>${params.name}</strong>`;
          return `<strong>${d.po}</strong><br/>
            <span style="color:#94a3b8">件名:</span> ${d.partName}<br/>
            <span style="color:#94a3b8">类型:</span> ${d.urgency}<br/>
            <span style="color:#94a3b8">当前:</span> ${NODES[d.node - 1]?.name || '-'}<br/>
            <span style="color:#94a3b8">货代:</span> ${d.forwarder}<br/>
            <span style="color:#94a3b8">ETA:</span> ${d.eta}`;
        },
      },
    };

    chartInstance.current.setOption(option);

    const handleResize = () => chartInstance.current?.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chartInstance.current?.dispose();
    };
  }, []);

  return (
    <div className="glass-panel p-4 flex flex-col" style={{ height: '420px' }}>
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="text-sm font-bold text-white">全球物流轨迹</h3>
          <p className="text-[10px] text-slate-400">实时追踪全球航材采购运输路线</p>
        </div>
        <div className="flex gap-3">
          {[
            { c: '#c026d3', l: 'AOG' },
            { c: '#3b82f6', l: '常规' },
            { c: '#ef4444', l: '超时' },
            { c: '#10b981', l: '已完成' },
            { c: '#f59e0b', l: '厦门' },
          ].map(i => (
            <div key={i.l} className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full" style={{ background: i.c }} />
              <span className="text-[10px] text-slate-400">{i.l}</span>
            </div>
          ))}
        </div>
      </div>
      <div ref={chartRef} className="flex-1" style={{ minHeight: 0 }} />
    </div>
  );
};
