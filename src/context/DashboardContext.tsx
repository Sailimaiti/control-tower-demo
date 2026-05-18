import React, { createContext, useContext, useState, useCallback } from 'react';
import type { TabId } from '@/types';

type View = 'main' | 'carrier-portal';

interface DashboardState {
  activeTab: TabId;
  aogMode: boolean;
  selectedOrderId: string | null;
  timeRange: '日' | '周' | '月' | '年';
  view: View;
  carrierPortalLang: 'zh' | 'en';
}

interface DashboardContextType {
  state: DashboardState;
  setActiveTab: (tab: TabId) => void;
  toggleAOGMode: () => void;
  selectOrder: (id: string | null) => void;
  setTimeRange: (r: '日' | '周' | '月' | '年') => void;
  setView: (v: View) => void;
  setCarrierPortalLang: (l: 'zh' | 'en') => void;
}

const DashboardContext = createContext<DashboardContextType | null>(null);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DashboardState>({
    activeTab: '全链路监控',
    aogMode: false,
    selectedOrderId: null,
    timeRange: '月',
    view: 'main',
    carrierPortalLang: 'zh',
  });

  const setActiveTab = useCallback((tab: TabId) => {
    setState(prev => ({ ...prev, activeTab: tab, view: 'main' }));
  }, []);

  const toggleAOGMode = useCallback(() => {
    setState(prev => ({ ...prev, aogMode: !prev.aogMode }));
  }, []);

  const selectOrder = useCallback((id: string | null) => {
    setState(prev => ({ ...prev, selectedOrderId: id }));
  }, []);

  const setTimeRange = useCallback((r: '日' | '周' | '月' | '年') => {
    setState(prev => ({ ...prev, timeRange: r }));
  }, []);

  const setView = useCallback((v: View) => {
    setState(prev => ({ ...prev, view: v }));
  }, []);

  const setCarrierPortalLang = useCallback((l: 'zh' | 'en') => {
    setState(prev => ({ ...prev, carrierPortalLang: l }));
  }, []);

  return (
    <DashboardContext.Provider value={{
      state, setActiveTab, toggleAOGMode, selectOrder, setTimeRange, setView, setCarrierPortalLang,
    }}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) throw new Error('useDashboard must be used within DashboardProvider');
  return context;
}
