export type OrderType = 'AOG' | '常规' | '返回件';
export type OrderStatus = 'normal' | 'warning' | 'overdue' | 'completed';
export type RouteType = '美国直达' | '欧洲直达' | '香港中转' | '新加坡' | '其他';

// 业务线路分类（对应图一的4条线路）
export type RouteCategory = 'dom' | 'a' | 'b' | 'c';
export type RouteCategoryLabel = '国内' | '海外A-香港中转' | '海外B-直飞' | '海外C-快递直达';

export type AlertLevel = '高' | '中' | '低';
export type TimeRange = '今日' | '近7天' | '近30天' | '本季度';
export type TimeRangeValue = 'today' | 'week' | 'month' | 'quarter';

// 统一里程碑（6大阶段，所有线路通用）
export type MilestoneId = 'shipped' | 'collection' | 'mainline' | 'transit' | 'clearance' | 'delivered';

export interface Milestone {
  id: MilestoneId;
  label: string;
  labelEn: string;
}

// 线路专属原子节点
export interface RouteNode {
  id: string;
  name: string;
  nameEn: string;
  milestone: MilestoneId;  // 映射到统一里程碑
  aogHours: number;        // AOG标准时效
  normalHours: number;     // 常规标准时效
}

export interface Order {
  id: string;
  po: string;
  partNo: string;
  partName: string;
  urgency: OrderType;
  supplier: string;
  supplierCountry?: string;
  forwarder: string;
  forwarderName?: string;
  route: RouteType;              // 原有地理线路（保留兼容）
  routeCategory: RouteCategory;  // 新增：业务线路分类 dom/a/b/c
  routeCategoryLabel: RouteCategoryLabel;
  node: number;                  // 当前所在原子节点索引（在所属线路的节点数组中的位置）
  milestone: MilestoneId;        // 当前所在统一里程碑
  status: OrderStatus;
  eta: string;
  progress: number;
  awb: string | null;
  flight: string | null;
  times: (string | null)[];      // 各节点时间戳（与线路节点数组一一对应）
  lat?: number | null;
  lng?: number | null;
  hkTransit?: boolean;
  hkAir?: boolean;
  hkLand?: boolean;
  plate?: string | null;
  elapsedHours: number;          // 已耗时（小时）
  totalSlaHours: number;         // 全链条SLA（小时）
  createdAt: string;              // 下单时间（YYYY-MM-DD）
  nodeActualHours: (number | null)[];  // 每个节点实际耗时（小时），null表示未完成
  nodeOverdue: (boolean | null)[];     // 每个节点是否超时，null表示未完成
}

// 环节统计指标
export interface NodeStats {
  nodeId: string;
  nodeName: string;
  nodeNameEn: string;
  milestone: MilestoneId;
  slaHours: number;            // 常规SLA
  aogHours: number;            // AOG SLA
  totalOrders: number;         // 总订单数
  overdueOrders: number;       // 超时订单数
  overdueRate: number;         // 超时占比 %
  avgDelayHours: number;       // 平均延迟时长（实际-标准）
  avgActualHours: number;      // 平均实际耗时
  onTimeRate: number;          // 准时率 %
}

// 里程碑统计指标
export interface MilestoneStats {
  milestoneId: MilestoneId | 'all';
  milestoneName: string;
  totalOrders: number;
  overdueOrders: number;
  overdueRate: number;
  slaHours: number;
  avgDelayHours: number;
  onTimeRate: number;
}

// 返回件流程节点定义
export type ReturnNodeId = 'RT-01' | 'RT-02' | 'RT-03' | 'RT-04' | 'RT-05' | 'RT-06';
export type ReturnMilestoneId = 'new_inbound' | 'new_dispatch' | 'old_return';

export interface ReturnNode {
  id: ReturnNodeId;
  name: string;
  nameEn: string;
  milestone: ReturnMilestoneId;
  slaHours: number;
}

export interface ReturnOrder {
  id: string;
  roNumber: string;
  originalPo: string;
  partNo: string;
  partName: string;
  status: 'pending' | 'processing' | 'shipped' | 'completed';
  currentNode: number;              // 当前所在节点索引 1-6
  milestone: ReturnMilestoneId;     // 当前所在里程碑
  nodeTimes: (string | null)[];     // 6个节点的时间戳
  nodeActualHours: (number | null)[];  // 每个节点实际耗时
  nodeOverdue: (boolean | null)[];     // 每个节点是否超时
  newItemSn: string;                // 新件序列号
  oldItemSn: string;                // 旧件序列号
  bindStatus: 'bound' | 'unbound' | 'pending';  // 新旧件绑定状态
  createdAt: string;
  etd: string;
  daysRemaining: number;
  isOverdue: boolean;
  elapsedHours: number;             // 已耗时
  totalSlaHours: number;            // 全链路SLA
}

export interface NodeMetric {
  nodeId: number;
  nodeName: string;
  standardHours: number;
  actualAvgHours: number;
  delayAvgHours: number;
  totalOrders: number;
  onTimeOrders: number;
  delayedOrders: number;
  onTimeRate: number;
}

export interface Forwarder {
  id: string;
  code: string;
  name: string;
  type: '海外' | '香港';
  // 抽象得分（0-100，雷达图/综合评分用）
  pickupTimeliness: number;
  airportOpTimeliness: number;
  deliveryTimeliness: number;
  onTimeRate: number;
  uploadRate: number;
  exceptionRate: number;
  totalOrders: number;
  delayedOrders: number;
  delayRatio: number;
  avgDelayHours: number;
  trend: 'up' | 'down' | 'stable';
  compositeScore: number;
  // 原始业务值（PRD Demo 新增）
  avgPickupHours: number;      // 平均提货时效(h)
  avgOperationHours: number;   // 平均操作时效(h)
}

export interface Alert {
  id: string;
  level: AlertLevel;
  title: string;
  message: string;
  orderId?: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface KPI {
  label: string;
  value: string | number;
  unit: string;
  trend: 'up' | 'down' | 'neutral';
  subtitle: string;
  cardClass: string;
  tooltip: string;
}

export interface TabDef {
  id: string;
  label: string;
  badge?: number;
}

export type TabId = '全链路监控' | '订单管理' | '货代履约' | '返回件链路';
