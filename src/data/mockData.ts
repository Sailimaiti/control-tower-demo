import type {
  Order, ReturnOrder, ReturnNode, ReturnMilestoneId, NodeMetric, Forwarder, Alert, KPI, TabDef,
  RouteNode, RouteCategory, Milestone, MilestoneId, NodeStats, TimeRangeValue, MilestoneStats,
} from '@/types';

// ==================== UNIFIED MILESTONES (6 stages, all routes) ====================
export const MILESTONES: Milestone[] = [
  { id: 'shipped', label: '已发货', labelEn: 'Shipped' },
  { id: 'collection', label: '头程集货', labelEn: 'Collection' },
  { id: 'mainline', label: '干线运输', labelEn: 'Mainline' },
  { id: 'transit', label: '中转', labelEn: 'Transit' },
  { id: 'clearance', label: '清关+末端', labelEn: 'Clearance & Last Mile' },
  { id: 'delivered', label: '已签收', labelEn: 'Delivered' },
];

export function getMilestoneIndex(msId: MilestoneId): number {
  return MILESTONES.findIndex(m => m.id === msId);
}

// ==================== ROUTE-SPECIFIC ATOMIC NODES ====================

// 国内线路: 供应商 -> 北京仓 -> 顺丰/邮政 -> 太古工厂
export const DOM_NODES: RouteNode[] = [
  { id: 'DOM-01', name: 'PO下达', nameEn: 'PO Issued', milestone: 'shipped', aogHours: 2, normalHours: 24 },
  { id: 'DOM-02', name: '供应商发货', nameEn: 'Supplier Shipped', milestone: 'shipped', aogHours: 4, normalHours: 24 },
  { id: 'DOM-03', name: '揽收', nameEn: 'Pickup', milestone: 'collection', aogHours: 2, normalHours: 12 },
  { id: 'DOM-04', name: '到达北京仓', nameEn: 'Arrived Beijing WH', milestone: 'collection', aogHours: 12, normalHours: 24 },
  { id: 'DOM-05', name: '北京仓出库', nameEn: 'Beijing WH Outbound', milestone: 'collection', aogHours: 4, normalHours: 12 },
  { id: 'DOM-06', name: '干线发运', nameEn: 'Line Haul', milestone: 'mainline', aogHours: 12, normalHours: 24 },
  { id: 'DOM-07', name: '到达太古工厂', nameEn: 'Arrived Taikoo', milestone: 'delivered', aogHours: 2, normalHours: 6 },
];

// 海外A-香港中转: 供应商 -> 海外货代仓 -> 海外机场 -> 香港机场 -> 厦门机场 -> 太古工厂
export const ROUTE_A_NODES: RouteNode[] = [
  { id: 'A-01', name: '已发货', nameEn: 'Shipped', milestone: 'shipped', aogHours: 2, normalHours: 24 },
  { id: 'A-02', name: '海外仓收货', nameEn: 'Overseas WH Receipt', milestone: 'collection', aogHours: 12, normalHours: 48 },
  { id: 'A-03', name: '海外仓发货', nameEn: 'Overseas WH Dispatch', milestone: 'collection', aogHours: 6, normalHours: 24 },
  { id: 'A-04', name: '到达海外机场', nameEn: 'Arrived Origin Airport', milestone: 'collection', aogHours: 6, normalHours: 24 },
  { id: 'A-05', name: '航班起飞', nameEn: 'Flight Departure', milestone: 'mainline', aogHours: 6, normalHours: 48 },
  { id: 'A-06', name: '到达香港机场', nameEn: 'Arrived HKG', milestone: 'transit', aogHours: 16, normalHours: 72 },
  { id: 'A-07', name: '香港清关完成', nameEn: 'HKG Customs Cleared', milestone: 'transit', aogHours: 4, normalHours: 24 },
  { id: 'A-08', name: '交接收货', nameEn: 'Handover Receipt', milestone: 'transit', aogHours: 4, normalHours: 12 },
  { id: 'A-09', name: '交接发货', nameEn: 'Handover Dispatch', milestone: 'transit', aogHours: 4, normalHours: 12 },
  { id: 'A-10', name: '二程起飞', nameEn: '2nd Flight Departure', milestone: 'mainline', aogHours: 6, normalHours: 24 },
  { id: 'A-11', name: '陆运发货', nameEn: 'Land Transport', milestone: 'mainline', aogHours: 4, normalHours: 12 },
  { id: 'A-12', name: '到达厦门机场', nameEn: 'Arrived XMN', milestone: 'clearance', aogHours: 2, normalHours: 6 },
  { id: 'A-13', name: '厦门清关完成', nameEn: 'XMN Customs Cleared', milestone: 'clearance', aogHours: 4, normalHours: 24 },
  { id: 'A-14', name: '陆运短驳', nameEn: 'Final Mile', milestone: 'clearance', aogHours: 6, normalHours: 12 },
  { id: 'A-15', name: '已签收', nameEn: 'Delivered', milestone: 'delivered', aogHours: 1, normalHours: 4 },
];

// 海外B-直飞: 供应商 -> 海外货代仓 -> 海外机场 -> 厦门机场 -> 太古工厂
export const ROUTE_B_NODES: RouteNode[] = [
  { id: 'B-01', name: '已发货', nameEn: 'Shipped', milestone: 'shipped', aogHours: 2, normalHours: 24 },
  { id: 'B-02', name: '海外仓收货', nameEn: 'Overseas WH Receipt', milestone: 'collection', aogHours: 12, normalHours: 48 },
  { id: 'B-03', name: '海外仓发货', nameEn: 'Overseas WH Dispatch', milestone: 'collection', aogHours: 6, normalHours: 24 },
  { id: 'B-04', name: '到达海外机场', nameEn: 'Arrived Origin Airport', milestone: 'collection', aogHours: 6, normalHours: 24 },
  { id: 'B-05', name: '航班起飞', nameEn: 'Flight Departure', milestone: 'mainline', aogHours: 6, normalHours: 48 },
  { id: 'B-06', name: '在途运输', nameEn: 'In Transit', milestone: 'mainline', aogHours: 16, normalHours: 96 },
  { id: 'B-07', name: '到达厦门机场', nameEn: 'Arrived XMN', milestone: 'clearance', aogHours: 2, normalHours: 6 },
  { id: 'B-08', name: '清关完成', nameEn: 'Customs Cleared', milestone: 'clearance', aogHours: 4, normalHours: 24 },
  { id: 'B-09', name: '陆运短驳', nameEn: 'Final Mile', milestone: 'clearance', aogHours: 6, normalHours: 12 },
  { id: 'B-10', name: '已签收', nameEn: 'Delivered', milestone: 'delivered', aogHours: 1, normalHours: 4 },
];

// 海外C-快递直达: 供应商 -> DHL/Fedex -> 太古工厂
export const ROUTE_C_NODES: RouteNode[] = [
  { id: 'C-01', name: '已发货', nameEn: 'Shipped', milestone: 'shipped', aogHours: 2, normalHours: 24 },
  { id: 'C-02', name: '快递揽收', nameEn: 'Express Pickup', milestone: 'collection', aogHours: 4, normalHours: 24 },
  { id: 'C-03', name: '出口报关', nameEn: 'Export Customs', milestone: 'collection', aogHours: 4, normalHours: 24 },
  { id: 'C-04', name: '航班起飞', nameEn: 'Flight Departure', milestone: 'mainline', aogHours: 6, normalHours: 48 },
  { id: 'C-05', name: '在途运输', nameEn: 'In Transit', milestone: 'mainline', aogHours: 16, normalHours: 96 },
  { id: 'C-06', name: '航班到达', nameEn: 'Flight Arrival', milestone: 'mainline', aogHours: 0, normalHours: 0 },
  { id: 'C-07', name: '进口清关', nameEn: 'Import Customs', milestone: 'clearance', aogHours: 4, normalHours: 48 },
  { id: 'C-08', name: '末端配送', nameEn: 'Final Delivery', milestone: 'clearance', aogHours: 6, normalHours: 24 },
  { id: 'C-09', name: '已签收', nameEn: 'Delivered', milestone: 'delivered', aogHours: 1, normalHours: 4 },
];

// Helper: get nodes by route category
export function getRouteNodes(category: RouteCategory): RouteNode[] {
  switch (category) {
    case 'dom': return DOM_NODES;
    case 'a': return ROUTE_A_NODES;
    case 'b': return ROUTE_B_NODES;
    case 'c': return ROUTE_C_NODES;
    default: return ROUTE_C_NODES;
  }
}

// Helper: calculate total SLA hours for a route
export function calculateTotalSla(category: RouteCategory, isAog: boolean): number {
  const nodes = getRouteNodes(category);
  return nodes.reduce((sum, n) => sum + (isAog ? n.aogHours : n.normalHours), 0);
}

// ==================== LEGACY NODES (keep for backward compat) ====================
export const NODES = [
  { id: 1, name: '订单确认', nameEn: 'Order Confirmed', aogH: 2, normalH: 24 },
  { id: 2, name: '备货完成', nameEn: 'Ready for Shipment', aogH: 12, normalH: 72 },
  { id: 3, name: '出口报关', nameEn: 'Export Customs', aogH: 4, normalH: 24 },
  { id: 4, name: '提货交运', nameEn: 'Pickup & Delivery', aogH: 6, normalH: 48 },
  { id: 5, name: '航班起飞', nameEn: 'Flight Departure', aogH: 6, normalH: 48 },
  { id: 6, name: '在途运输', nameEn: 'In Transit', aogH: 16, normalH: 96 },
  { id: 7, name: '航班到达', nameEn: 'Flight Arrival', aogH: 0, normalH: 0 },
  { id: 8, name: '进口清关', nameEn: 'Import Customs', aogH: 4, normalH: 48 },
  { id: 9, name: '内陆配送', nameEn: 'Domestic Delivery', aogH: 6, normalH: 24 },
  { id: 10, name: '到货验收', nameEn: 'Warehouse Receipt', aogH: 1, normalH: 4 },
];

export const IMPORT_NODES = NODES.slice(0, 9);

// ==================== SUPPLIERS ====================
export const SUPPLIERS = [
  { code: 'SUP-01', name: 'Honeywell Aerospace', country: '美国', type: '航空电子' },
  { code: 'SUP-02', name: 'Boeing Distribution', country: '美国', type: '结构件' },
  { code: 'SUP-03', name: 'GE Aviation', country: '美国', type: '发动机' },
  { code: 'SUP-04', name: 'Safran', country: '法国', type: '起落架' },
  { code: 'SUP-05', name: 'Liebherr-Aerospace', country: '德国', type: '空调系统' },
  { code: 'SUP-06', name: 'Airbus Services', country: '法国', type: 'A320部件' },
  { code: 'SUP-07', name: 'Mitsubishi Heavy Industries', country: '日本', type: '结构件' },
  { code: 'SUP-08', name: 'ST Aerospace', country: '新加坡', type: '标准件' },
  { code: 'SUP-09', name: '厦门本地供应商', country: '中国', type: '标准件' },
];

// ==================== CARRIERS / FORWARDERS ====================
export const CARRIERS: Forwarder[] = [
  { id: 'FF-01', code: 'FWD-01', name: 'DHL Global Forwarding', type: '海外', pickupTimeliness: 92, airportOpTimeliness: 88, deliveryTimeliness: 85, onTimeRate: 87, uploadRate: 94, exceptionRate: 3.2, totalOrders: 156, delayedOrders: 18, delayRatio: 11.5, avgDelayHours: 4.2, trend: 'up', compositeScore: 89.2, avgPickupHours: 2.8, avgOperationHours: 4.2 },
  { id: 'FF-02', code: 'FWD-02', name: 'Kuehne+Nagel', type: '海外', pickupTimeliness: 88, airportOpTimeliness: 91, deliveryTimeliness: 90, onTimeRate: 89, uploadRate: 91, exceptionRate: 2.8, totalOrders: 128, delayedOrders: 14, delayRatio: 10.9, avgDelayHours: 3.8, trend: 'stable', compositeScore: 90.5, avgPickupHours: 2.5, avgOperationHours: 3.8 },
  { id: 'FF-03', code: 'FWD-03', name: 'Expeditors', type: '海外', pickupTimeliness: 85, airportOpTimeliness: 87, deliveryTimeliness: 88, onTimeRate: 86, uploadRate: 88, exceptionRate: 4.1, totalOrders: 98, delayedOrders: 16, delayRatio: 16.3, avgDelayHours: 5.6, trend: 'down', compositeScore: 84.0, avgPickupHours: 4.5, avgOperationHours: 5.0 },
  { id: 'FF-04', code: 'FWD-04', name: 'DB Schenker', type: '海外', pickupTimeliness: 90, airportOpTimeliness: 85, deliveryTimeliness: 82, onTimeRate: 84, uploadRate: 85, exceptionRate: 5.0, totalOrders: 112, delayedOrders: 22, delayRatio: 19.6, avgDelayHours: 6.2, trend: 'down', compositeScore: 84.3, avgPickupHours: 4.2, avgOperationHours: 5.5 },
  { id: 'FF-05', code: 'FWD-05', name: '顺丰供应链(香港)', type: '香港', pickupTimeliness: 95, airportOpTimeliness: 93, deliveryTimeliness: 94, onTimeRate: 93, uploadRate: 97, exceptionRate: 1.5, totalOrders: 203, delayedOrders: 12, delayRatio: 5.9, avgDelayHours: 2.1, trend: 'up', compositeScore: 95.8, avgPickupHours: 1.8, avgOperationHours: 2.5 },
  { id: 'FF-06', code: 'FWD-06', name: '顺丰速运', type: '海外', pickupTimeliness: 96, airportOpTimeliness: 94, deliveryTimeliness: 95, onTimeRate: 94, uploadRate: 98, exceptionRate: 1.2, totalOrders: 320, delayedOrders: 8, delayRatio: 2.5, avgDelayHours: 1.5, trend: 'up', compositeScore: 96.5, avgPickupHours: 1.5, avgOperationHours: 2.0 },
  { id: 'FF-07', code: 'FWD-07', name: '中国邮政', type: '海外', pickupTimeliness: 85, airportOpTimeliness: 82, deliveryTimeliness: 80, onTimeRate: 81, uploadRate: 78, exceptionRate: 6.5, totalOrders: 89, delayedOrders: 25, delayRatio: 28.1, avgDelayHours: 8.2, trend: 'down', compositeScore: 79.5, avgPickupHours: 5.5, avgOperationHours: 6.5 },
];

// ==================== ORDERS (图一: 全球零部件采购物流) ====================
// 覆盖: 国内(dom) / 海外A-香港中转(a) / 海外B-直飞(b) / 海外C-快递直达(c)

function buildTimes(nodeCount: number, currentNode: number, baseTime: string): (string | null)[] {
  const times: (string | null)[] = Array(nodeCount).fill(null);
  const [date, time] = baseTime.split(' ');
  const [month, day] = date.split('-').map(Number);
  const [hour] = time.split(':').map(Number);
  for (let i = 0; i < currentNode && i < nodeCount; i++) {
    const d = new Date(2026, month - 1, day, hour);
    d.setHours(d.getHours() - (currentNode - i) * 12 + Math.floor(Math.random() * 6));
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mn = String(d.getMinutes()).padStart(2, '0');
    times[i] = `${mm}-${dd} ${hh}:${mn}`;
  }
  return times;
}

export const ORDERS: Order[] = [
  // ====== 国内线路 (dom) ======
  {
    id: 'ORD-016', po: 'PO-2026-051016', partNo: '305-030-410-0', partName: '发动机叶片',
    urgency: '常规', supplier: 'SUP-09', forwarder: 'FWD-06',
    route: '其他', routeCategory: 'dom', routeCategoryLabel: '国内',
    node: 5, milestone: 'collection',
    status: 'normal', eta: '2026-05-19 12:00', progress: 65,
    awb: 'SF1023456789', flight: null,
    times: buildTimes(7, 5, '05-18 08:30'),
    lat: 39.9, lng: 116.4,
    elapsedHours: 32, totalSlaHours: 126,
    createdAt: '2026-05-28',
    nodeActualHours: [21, 3, 31, 4, 17, null, null],
    nodeOverdue: [true, false, true, false, true, null, null],
  },
  {
    id: 'ORD-017', po: 'PO-2026-051017', partNo: 'AN960-15', partName: '大型垫圈',
    urgency: 'AOG', supplier: 'SUP-09', forwarder: 'FWD-07',
    route: '其他', routeCategory: 'dom', routeCategoryLabel: '国内',
    node: 3, milestone: 'collection',
    status: 'normal', eta: '2026-05-18 20:00', progress: 38,
    awb: 'EMS9876543210', flight: null,
    times: buildTimes(7, 3, '05-18 06:00'),
    lat: 39.9, lng: 116.4,
    elapsedHours: 18, totalSlaHours: 60,
    createdAt: '2026-05-16',
    nodeActualHours: [11, 79, 48, null, null, null, null],
    nodeOverdue: [false, true, false, null, null, null, null],
  },

  // ====== 海外A-香港中转 (a) ======
  {
    id: 'ORD-001', po: 'PO-2026-051001', partNo: '305-030-403-0', partName: '发动机点火电嘴',
    urgency: 'AOG', supplier: 'SUP-01', forwarder: 'FWD-05',
    route: '香港中转', routeCategory: 'a', routeCategoryLabel: '海外A-香港中转',
    node: 8, milestone: 'transit',
    status: 'normal', eta: '2026-05-13 18:00', progress: 52,
    awb: '999-12345678', flight: 'CX381',
    times: buildTimes(15, 8, '05-12 02:00'),
    lat: 22.3, lng: 114.1, hkTransit: true, hkAir: true,
    elapsedHours: 96, totalSlaHours: 380,
    createdAt: '2026-04-22',
    nodeActualHours: [133, 5, 16, 59, 3, 8, 26, 47, null, null, null, null, null, null, null],
    nodeOverdue: [true, true, false, false, true, true, true, false, null, null, null, null, null, null, null],
  },
  {
    id: 'ORD-005', po: 'PO-2026-051005', partNo: 'AN960-10', partName: '标准垫圈',
    urgency: 'AOG', supplier: 'SUP-05', forwarder: 'FWD-05',
    route: '香港中转', routeCategory: 'a', routeCategoryLabel: '海外A-香港中转',
    node: 13, milestone: 'clearance',
    status: 'normal', eta: '2026-05-12 16:00', progress: 88,
    awb: '999-33445566', flight: 'CX381',
    times: buildTimes(15, 13, '05-12 16:00'),
    lat: 24.5, lng: 118.1, hkTransit: true, hkLand: true, plate: '粤Z-A1234港',
    elapsedHours: 142, totalSlaHours: 380,
    createdAt: '2026-04-22',
    nodeActualHours: [55, 9, 1, 69, 65, 3, 25, 65, 13, 12, 11, 38, 44, null, null],
    nodeOverdue: [true, true, false, true, false, true, true, true, true, false, false, false, false, null, null],
  },
  {
    id: 'ORD-014', po: 'PO-2026-051014', partNo: 'MS27467T17B38P', partName: '信号插头',
    urgency: '常规', supplier: 'SUP-07', forwarder: 'FWD-05',
    route: '香港中转', routeCategory: 'a', routeCategoryLabel: '海外A-香港中转',
    node: 12, milestone: 'clearance',
    status: 'normal', eta: '2026-05-13 18:00', progress: 82,
    awb: '999-99001122', flight: 'NH929',
    times: buildTimes(15, 12, '05-12 18:00'),
    lat: 24.5, lng: 118.1, hkTransit: true, hkAir: true,
    elapsedHours: 136, totalSlaHours: 380,
    createdAt: '2026-05-17',
    nodeActualHours: [52, 4, 2, 17, 25, 109, 4, 67, 7, 84, 66, 95, null, null, null],
    nodeOverdue: [false, false, false, true, true, true, false, true, true, true, false, true, null, null, null],
  },
  {
    id: 'ORD-015', po: 'PO-2026-051015', partNo: 'BACB30NN5K6', partName: '钛合金螺栓',
    urgency: '常规', supplier: 'SUP-02', forwarder: 'FWD-05',
    route: '香港中转', routeCategory: 'a', routeCategoryLabel: '海外A-香港中转',
    node: 12, milestone: 'clearance',
    status: 'warning', eta: '2026-05-14 08:00', progress: 80,
    awb: '131-00112233', flight: 'CX381',
    times: buildTimes(15, 12, '05-12 08:00'),
    lat: 24.5, lng: 118.1, hkTransit: true, hkLand: true, plate: '粤Z-B5678港',
    elapsedHours: 128, totalSlaHours: 380,
    createdAt: '2026-03-23',
    nodeActualHours: [19, 25, 82, 13, 16, 10, 14, 6, 22, 69, 6, 3, null, null, null],
    nodeOverdue: [true, true, false, true, false, true, false, true, true, true, false, false, null, null, null],
  },

  // ====== 海外B-直飞 (b) ======
  {
    id: 'ORD-003', po: 'PO-2026-051003', partNo: 'MS27467T15B35P', partName: '传感器插头',
    urgency: 'AOG', supplier: 'SUP-03', forwarder: 'FWD-03',
    route: '美国直达', routeCategory: 'b', routeCategoryLabel: '海外B-直飞',
    node: 5, milestone: 'mainline',
    status: 'normal', eta: '2026-05-13 02:00', progress: 48,
    awb: '016-11223344', flight: 'MU587',
    times: buildTimes(10, 5, '05-13 02:00'),
    lat: 40.7, lng: -74.0,
    elapsedHours: 68, totalSlaHours: 310,
    createdAt: '2026-04-16',
    nodeActualHours: [1, 4, 56, 32, 6, null, null, null, null, null],
    nodeOverdue: [false, false, false, true, false, null, null, null, null, null],
  },
  {
    id: 'ORD-004', po: 'PO-2026-051004', partNo: 'BACB30NN3K4', partName: '结构螺栓',
    urgency: 'AOG', supplier: 'SUP-04', forwarder: 'FWD-02',
    route: '欧洲直达', routeCategory: 'b', routeCategoryLabel: '海外B-直飞',
    node: 6, milestone: 'mainline',
    status: 'normal', eta: '2026-05-13 06:00', progress: 58,
    awb: '999-22334455', flight: 'CZ303',
    times: buildTimes(10, 6, '05-13 06:00'),
    lat: 48.8, lng: 2.3,
    elapsedHours: 82, totalSlaHours: 310,
    createdAt: '2026-03-12',
    nodeActualHours: [17, 4, 17, 90, 75, 26, null, null, null, null],
    nodeOverdue: [true, false, true, true, true, true, null, null, null, null],
  },
  {
    id: 'ORD-010', po: 'PO-2026-051010', partNo: 'BACB30NN4K5', partName: '高强度螺栓',
    urgency: '常规', supplier: 'SUP-04', forwarder: 'FWD-04',
    route: '欧洲直达', routeCategory: 'b', routeCategoryLabel: '海外B-直飞',
    node: 4, milestone: 'collection',
    status: 'warning', eta: '2026-05-16 14:00', progress: 35,
    awb: '016-55667788', flight: 'LH780',
    times: buildTimes(10, 4, '05-16 14:00'),
    lat: 50.1, lng: 8.6,
    elapsedHours: 38, totalSlaHours: 310,
    createdAt: '2026-05-25',
    nodeActualHours: [46, 2, 23, 43, null, null, null, null, null, null],
    nodeOverdue: [false, false, true, false, null, null, null, null, null, null],
  },
  {
    id: 'ORD-012', po: 'PO-2026-051012', partNo: '305-030-407-0', partName: '燃烧室衬套',
    urgency: '常规', supplier: 'SUP-03', forwarder: 'FWD-02',
    route: '欧洲直达', routeCategory: 'b', routeCategoryLabel: '海外B-直飞',
    node: 5, milestone: 'mainline',
    status: 'normal', eta: '2026-05-14 10:00', progress: 48,
    awb: '131-77889900', flight: 'MU771',
    times: buildTimes(10, 5, '05-14 10:00'),
    lat: 51.4, lng: -0.1,
    elapsedHours: 58, totalSlaHours: 310,
    createdAt: '2026-03-24',
    nodeActualHours: [5, 23, 35, 64, 25, null, null, null, null, null],
    nodeOverdue: [true, true, true, false, true, null, null, null, null, null],
  },

  // ====== 海外C-快递直达 (c) ======
  {
    id: 'ORD-002', po: 'PO-2026-051002', partNo: 'BACC45FN14-7S', partName: '航空电子连接器',
    urgency: 'AOG', supplier: 'SUP-02', forwarder: 'FWD-01',
    route: '美国直达', routeCategory: 'c', routeCategoryLabel: '海外C-快递直达',
    node: 4, milestone: 'mainline',
    status: 'normal', eta: '2026-05-12 20:00', progress: 42,
    awb: '131-87654321', flight: 'CZ327',
    times: buildTimes(9, 4, '05-12 20:00'),
    lat: 34.0, lng: -118.2,
    elapsedHours: 28, totalSlaHours: 292,
    createdAt: '2026-05-27',
    nodeActualHours: [2, 74, 3, 6, null, null, null, null, null],
    nodeOverdue: [false, true, true, true, null, null, null, null, null],
  },
  {
    id: 'ORD-006', po: 'PO-2026-051006', partNo: 'NAS1149DN832K', partName: '密封垫片',
    urgency: 'AOG', supplier: 'SUP-06', forwarder: 'FWD-01',
    route: '欧洲直达', routeCategory: 'c', routeCategoryLabel: '海外C-快递直达',
    node: 9, milestone: 'delivered',
    status: 'completed', eta: '已完成', progress: 100,
    awb: '131-44556677', flight: 'CA931',
    times: buildTimes(9, 9, '05-10 09:00'),
    elapsedHours: 88, totalSlaHours: 292,
    createdAt: '2026-04-11',
    nodeActualHours: [6, 13, 119, 8, 34, 22, 2, 14, 5],
    nodeOverdue: [true, true, true, true, true, true, false, true, true],
  },
  {
    id: 'ORD-007', po: 'PO-2026-051007', partNo: '305-030-405-0', partName: '燃油喷嘴',
    urgency: '常规', supplier: 'SUP-01', forwarder: 'FWD-01',
    route: '美国直达', routeCategory: 'c', routeCategoryLabel: '海外C-快递直达',
    node: 1, milestone: 'shipped',
    status: 'normal', eta: '2026-05-18 12:00', progress: 10,
    awb: null, flight: null,
    times: buildTimes(9, 1, '05-18 12:00'),
    lat: 41.8, lng: -87.6,
    elapsedHours: 6, totalSlaHours: 292,
    createdAt: '2026-04-17',
    nodeActualHours: [14, null, null, null, null, null, null, null, null],
    nodeOverdue: [true, null, null, null, null, null, null, null, null],
  },
  {
    id: 'ORD-008', po: 'PO-2026-051008', partNo: 'BACC45FN16-8S', partName: '电源连接器',
    urgency: '常规', supplier: 'SUP-02', forwarder: 'FWD-03',
    route: '美国直达', routeCategory: 'c', routeCategoryLabel: '海外C-快递直达',
    node: 2, milestone: 'collection',
    status: 'normal', eta: '2026-05-19 10:00', progress: 20,
    awb: null, flight: null,
    times: buildTimes(9, 2, '05-19 10:00'),
    lat: 33.7, lng: -84.3,
    elapsedHours: 14, totalSlaHours: 292,
    createdAt: '2026-05-05',
    nodeActualHours: [7, 69, null, null, null, null, null, null, null],
    nodeOverdue: [true, false, null, null, null, null, null, null, null],
  },
  {
    id: 'ORD-009', po: 'PO-2026-051009', partNo: 'MS24665-153', partName: '弹簧卡圈',
    urgency: '常规', supplier: 'SUP-08', forwarder: 'FWD-02',
    route: '新加坡', routeCategory: 'c', routeCategoryLabel: '海外C-快递直达',
    node: 3, milestone: 'collection',
    status: 'normal', eta: '2026-05-17 16:00', progress: 30,
    awb: null, flight: null,
    times: buildTimes(9, 3, '05-17 16:00'),
    lat: 1.3, lng: 103.8,
    elapsedHours: 22, totalSlaHours: 292,
    createdAt: '2026-05-01',
    nodeActualHours: [8, 13, 6, null, null, null, null, null, null],
    nodeOverdue: [true, true, true, null, null, null, null, null, null],
  },
  {
    id: 'ORD-011', po: 'PO-2026-051011', partNo: 'AN960-12', partName: '大垫圈',
    urgency: '常规', supplier: 'SUP-05', forwarder: 'FWD-01',
    route: '美国直达', routeCategory: 'c', routeCategoryLabel: '海外C-快递直达',
    node: 5, milestone: 'mainline',
    status: 'normal', eta: '2026-05-15 20:00', progress: 52,
    awb: '999-66778899', flight: 'UA857',
    times: buildTimes(9, 5, '05-15 20:00'),
    lat: 29.9, lng: -95.3,
    elapsedHours: 44, totalSlaHours: 292,
    createdAt: '2026-03-06',
    nodeActualHours: [1, 49, 7, 137, 4, null, null, null, null],
    nodeOverdue: [false, true, true, true, false, null, null, null, null],
  },
  {
    id: 'ORD-013', po: 'PO-2026-051013', partNo: 'BACC45FN20-10S', partName: '高频连接器',
    urgency: '常规', supplier: 'SUP-01', forwarder: 'FWD-03',
    route: '美国直达', routeCategory: 'c', routeCategoryLabel: '海外C-快递直达',
    node: 6, milestone: 'mainline',
    status: 'normal', eta: '2026-05-13 14:00', progress: 64,
    awb: '016-88990011', flight: 'MF809',
    times: buildTimes(9, 6, '05-13 14:00'),
    elapsedHours: 62, totalSlaHours: 292,
    createdAt: '2026-05-21',
    nodeActualHours: [26, 37, 60, 5, 42, 137, null, null, null],
    nodeOverdue: [true, false, true, true, false, true, null, null, null],
  },
];

// ==================== RETURN ORDER NODES (图二: 厦门替换件返回物流) ====================
export const RETURN_NODES: ReturnNode[] = [
  { id: 'RT-01', name: '新件收货', nameEn: 'New Item Receipt', milestone: 'new_inbound', slaHours: 2 },
  { id: 'RT-02', name: '新件质检', nameEn: 'New Item QC', milestone: 'new_inbound', slaHours: 4 },
  { id: 'RT-03', name: '新件入库', nameEn: 'New Item Putaway', milestone: 'new_dispatch', slaHours: 2 },
  { id: 'RT-04', name: '新件发料', nameEn: 'New Item Dispatch', milestone: 'new_dispatch', slaHours: 24 },
  { id: 'RT-05', name: '旧件入库', nameEn: 'Old Item Return', milestone: 'old_return', slaHours: 4 },
  { id: 'RT-06', name: '旧件发出', nameEn: 'Old Item Shipout', milestone: 'old_return', slaHours: 48 },
];

export const RETURN_MILESTONES = [
  { id: 'new_inbound' as ReturnMilestoneId, label: '新件收货质检', labelEn: 'New Item Inbound' },
  { id: 'new_dispatch' as ReturnMilestoneId, label: '新件入库发料', labelEn: 'New Item Dispatch' },
  { id: 'old_return' as ReturnMilestoneId, label: '旧件返回', labelEn: 'Old Item Return' },
];

export function getReturnMilestoneIndex(msId: ReturnMilestoneId): number {
  return RETURN_MILESTONES.findIndex(m => m.id === msId);
}

// ==================== RETURN ORDERS (图二: 厦门替换件返回物流) ====================
export const RETURN_ORDERS: ReturnOrder[] = [
  // RT-01 新件收货
  {
    id: 'RTO-001', roNumber: 'RO-2026-051001', originalPo: 'PO-2026-050101',
    partNo: '305-030-401-0', partName: '发动机喷嘴',
    status: 'processing', currentNode: 1, milestone: 'new_inbound',
    nodeTimes: ['05-18 08:00', null, null, null, null, null],
    nodeActualHours: [1, null, null, null, null, null],
    nodeOverdue: [false, null, null, null, null, null],
    newItemSn: 'SN-NEW-20260518001', oldItemSn: 'SN-OLD-20260518001',
    bindStatus: 'bound',
    createdAt: '2026-05-18', etd: '2026-05-25',
    daysRemaining: 5, isOverdue: false,
    elapsedHours: 1, totalSlaHours: 80,
  },
  // RT-02 新件质检
  {
    id: 'RTO-002', roNumber: 'RO-2026-051002', originalPo: 'PO-2026-050102',
    partNo: 'BACC45FN10-3S', partName: '低频连接器',
    status: 'processing', currentNode: 2, milestone: 'new_inbound',
    nodeTimes: ['05-18 06:00', '05-18 12:00', null, null, null, null],
    nodeActualHours: [2, 6, null, null, null, null],
    nodeOverdue: [false, true, null, null, null, null],
    newItemSn: 'SN-NEW-20260518002', oldItemSn: 'SN-OLD-20260518002',
    bindStatus: 'bound',
    createdAt: '2026-05-18', etd: '2026-05-24',
    daysRemaining: 4, isOverdue: false,
    elapsedHours: 8, totalSlaHours: 80,
  },
  // RT-03 新件入库
  {
    id: 'RTO-003', roNumber: 'RO-2026-051003', originalPo: 'PO-2026-050103',
    partNo: 'MS27467T11B31P', partName: '数据插头',
    status: 'processing', currentNode: 3, milestone: 'new_dispatch',
    nodeTimes: ['05-17 08:00', '05-17 10:00', '05-17 14:00', null, null, null],
    nodeActualHours: [2, 2, 4, null, null, null],
    nodeOverdue: [false, false, false, null, null, null],
    newItemSn: 'SN-NEW-20260517003', oldItemSn: 'SN-OLD-20260517003',
    bindStatus: 'bound',
    createdAt: '2026-05-17', etd: '2026-05-23',
    daysRemaining: 3, isOverdue: false,
    elapsedHours: 8, totalSlaHours: 80,
  },
  // RT-04 新件发料
  {
    id: 'RTO-004', roNumber: 'RO-2026-051004', originalPo: 'PO-2026-050104',
    partNo: 'BACB30NN1K2', partName: '普通螺栓',
    status: 'processing', currentNode: 4, milestone: 'new_dispatch',
    nodeTimes: ['05-16 08:00', '05-16 12:00', '05-16 14:00', '05-17 10:00', null, null],
    nodeActualHours: [2, 4, 2, 20, null, null],
    nodeOverdue: [false, false, false, false, null, null],
    newItemSn: 'SN-NEW-20260516004', oldItemSn: 'SN-OLD-20260516004',
    bindStatus: 'bound',
    createdAt: '2026-05-16', etd: '2026-05-22',
    daysRemaining: 2, isOverdue: false,
    elapsedHours: 28, totalSlaHours: 80,
  },
  // RT-04 新件发料 (超期未返回旧件)
  {
    id: 'RTO-005', roNumber: 'RO-2026-051005', originalPo: 'PO-2026-050105',
    partNo: 'AN960-6', partName: '小垫圈',
    status: 'processing', currentNode: 4, milestone: 'new_dispatch',
    nodeTimes: ['05-10 08:00', '05-10 12:00', '05-10 14:00', '05-11 08:00', null, null],
    nodeActualHours: [2, 4, 2, 48, null, null],
    nodeOverdue: [false, false, false, true, null, null],
    newItemSn: 'SN-NEW-20260510005', oldItemSn: '',
    bindStatus: 'unbound',
    createdAt: '2026-05-10', etd: '2026-05-17',
    daysRemaining: -3, isOverdue: true,
    elapsedHours: 56, totalSlaHours: 80,
  },
  // RT-05 旧件入库
  {
    id: 'RTO-006', roNumber: 'RO-2026-051006', originalPo: 'PO-2026-050106',
    partNo: 'NAS1149DN824K', partName: '普通密封垫',
    status: 'shipped', currentNode: 5, milestone: 'old_return',
    nodeTimes: ['05-15 08:00', '05-15 12:00', '05-15 14:00', '05-16 08:00', '05-18 10:00', null],
    nodeActualHours: [2, 4, 2, 18, 6, null],
    nodeOverdue: [false, false, false, false, false, null],
    newItemSn: 'SN-NEW-20260515006', oldItemSn: 'SN-OLD-20260518006',
    bindStatus: 'bound',
    createdAt: '2026-05-15', etd: '2026-05-21',
    daysRemaining: 1, isOverdue: false,
    elapsedHours: 32, totalSlaHours: 80,
  },
  // RT-05 旧件入库 (绑定失败)
  {
    id: 'RTO-007', roNumber: 'RO-2026-051007', originalPo: 'PO-2026-050107',
    partNo: '305-030-397-0', partName: '旧型号喷嘴',
    status: 'shipped', currentNode: 5, milestone: 'old_return',
    nodeTimes: ['05-14 08:00', '05-14 12:00', '05-14 14:00', '05-15 08:00', '05-17 16:00', null],
    nodeActualHours: [2, 4, 2, 22, 8, null],
    nodeOverdue: [false, false, false, false, false, null],
    newItemSn: 'SN-NEW-20260514007', oldItemSn: 'SN-OLD-UNKNOWN',
    bindStatus: 'unbound',
    createdAt: '2026-05-14', etd: '2026-05-20',
    daysRemaining: 0, isOverdue: false,
    elapsedHours: 38, totalSlaHours: 80,
  },
  // RT-06 旧件发出 (已完成)
  {
    id: 'RTO-008', roNumber: 'RO-2026-051008', originalPo: 'PO-2026-050108',
    partNo: 'BACC45FN8-1S', partName: '老式连接器',
    status: 'completed', currentNode: 6, milestone: 'old_return',
    nodeTimes: ['05-12 08:00', '05-12 12:00', '05-12 14:00', '05-13 08:00', '05-14 10:00', '05-16 14:00'],
    nodeActualHours: [2, 4, 2, 18, 4, 52],
    nodeOverdue: [false, false, false, false, false, false],
    newItemSn: 'SN-NEW-20260512008', oldItemSn: 'SN-OLD-20260514008',
    bindStatus: 'bound',
    createdAt: '2026-05-12', etd: '2026-05-18',
    daysRemaining: 0, isOverdue: false,
    elapsedHours: 82, totalSlaHours: 80,
  },
  // RT-06 旧件发出 (已完成，有延迟)
  {
    id: 'RTO-009', roNumber: 'RO-2026-051009', originalPo: 'PO-2026-050109',
    partNo: 'MS24665-153', partName: '弹簧卡圈',
    status: 'completed', currentNode: 6, milestone: 'old_return',
    nodeTimes: ['05-11 08:00', '05-11 12:00', '05-11 14:00', '05-12 08:00', '05-13 10:00', '05-17 16:00'],
    nodeActualHours: [2, 4, 2, 20, 6, 78],
    nodeOverdue: [false, false, false, false, false, true],
    newItemSn: 'SN-NEW-20260511009', oldItemSn: 'SN-OLD-20260513009',
    bindStatus: 'bound',
    createdAt: '2026-05-11', etd: '2026-05-17',
    daysRemaining: 0, isOverdue: false,
    elapsedHours: 112, totalSlaHours: 80,
  },
  // RT-01 新件收货 (待处理)
  {
    id: 'RTO-010', roNumber: 'RO-2026-051010', originalPo: 'PO-2026-050110',
    partNo: '305-030-405-0', partName: '燃油喷嘴',
    status: 'pending', currentNode: 1, milestone: 'new_inbound',
    nodeTimes: ['05-18 10:00', null, null, null, null, null],
    nodeActualHours: [1, null, null, null, null, null],
    nodeOverdue: [false, null, null, null, null, null],
    newItemSn: 'SN-NEW-20260518010', oldItemSn: 'SN-OLD-20260518010',
    bindStatus: 'bound',
    createdAt: '2026-05-18', etd: '2026-05-26',
    daysRemaining: 6, isOverdue: false,
    elapsedHours: 1, totalSlaHours: 80,
  },
  // RT-02 新件质检 (质检中)
  {
    id: 'RTO-011', roNumber: 'RO-2026-051011', originalPo: 'PO-2026-050111',
    partNo: 'BACC45FN14-7S', partName: '航空电子连接器',
    status: 'processing', currentNode: 2, milestone: 'new_inbound',
    nodeTimes: ['05-18 06:00', '05-18 14:00', null, null, null, null],
    nodeActualHours: [2, 8, null, null, null, null],
    nodeOverdue: [false, false, null, null, null, null],
    newItemSn: 'SN-NEW-20260518011', oldItemSn: 'SN-OLD-20260518011',
    bindStatus: 'bound',
    createdAt: '2026-05-18', etd: '2026-05-25',
    daysRemaining: 5, isOverdue: false,
    elapsedHours: 10, totalSlaHours: 80,
  },
  // RT-05 旧件入库 (超期)
  {
    id: 'RTO-012', roNumber: 'RO-2026-051012', originalPo: 'PO-2026-050112',
    partNo: 'BACB30NN3K4', partName: '结构螺栓',
    status: 'shipped', currentNode: 5, milestone: 'old_return',
    nodeTimes: ['05-08 08:00', '05-08 12:00', '05-08 14:00', '05-09 08:00', '05-12 16:00', null],
    nodeActualHours: [2, 4, 2, 20, 12, null],
    nodeOverdue: [false, false, false, false, true, null],
    newItemSn: 'SN-NEW-20260508012', oldItemSn: 'SN-OLD-20260512012',
    bindStatus: 'bound',
    createdAt: '2026-05-08', etd: '2026-05-15',
    daysRemaining: -2, isOverdue: true,
    elapsedHours: 40, totalSlaHours: 80,
  },
];

// ==================== RETURN ORDER STATISTICS ====================
export function generateReturnNodeStats(orders: ReturnOrder[]) {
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

// ==================== NODE METRICS (Legacy - keep for charts) ====================
export const NODE_METRICS: NodeMetric[] = [
  { nodeId: 1, nodeName: '订单确认', standardHours: 24, actualAvgHours: 22.5, delayAvgHours: 8.2, totalOrders: 56, onTimeOrders: 52, delayedOrders: 4, onTimeRate: 92.9 },
  { nodeId: 2, nodeName: '备货完成', standardHours: 72, actualAvgHours: 78.3, delayAvgHours: 18.5, totalOrders: 53, onTimeOrders: 42, delayedOrders: 11, onTimeRate: 79.2 },
  { nodeId: 3, nodeName: '出口报关', standardHours: 24, actualAvgHours: 28.6, delayAvgHours: 12.4, totalOrders: 48, onTimeOrders: 38, delayedOrders: 10, onTimeRate: 79.2 },
  { nodeId: 4, nodeName: '提货交运', standardHours: 48, actualAvgHours: 55.2, delayAvgHours: 22.8, totalOrders: 45, onTimeOrders: 32, delayedOrders: 13, onTimeRate: 71.1 },
  { nodeId: 5, nodeName: '航班起飞', standardHours: 48, actualAvgHours: 45.8, delayAvgHours: 6.2, totalOrders: 40, onTimeOrders: 35, delayedOrders: 5, onTimeRate: 87.5 },
  { nodeId: 6, nodeName: '在途运输', standardHours: 96, actualAvgHours: 92.4, delayAvgHours: 18.6, totalOrders: 35, onTimeOrders: 30, delayedOrders: 5, onTimeRate: 85.7 },
  { nodeId: 7, nodeName: '航班到达', standardHours: 0, actualAvgHours: 2.5, delayAvgHours: 2.5, totalOrders: 30, onTimeOrders: 27, delayedOrders: 3, onTimeRate: 90.0 },
  { nodeId: 8, nodeName: '进口清关', standardHours: 48, actualAvgHours: 52.8, delayAvgHours: 14.2, totalOrders: 30, onTimeOrders: 24, delayedOrders: 6, onTimeRate: 80.0 },
  { nodeId: 9, nodeName: '内陆配送', standardHours: 24, actualAvgHours: 22.1, delayAvgHours: 4.8, totalOrders: 24, onTimeOrders: 22, delayedOrders: 2, onTimeRate: 91.7 },
];

// ==================== ALERTS ====================
export const ALERTS: Alert[] = [
  { id: 'ALT-001', level: '高', title: '急件订单严重超时', message: 'PO-2026-051001 已滞留香港机场超24h，触发红色预警，建议立即联系货代顺丰供应链协调二程航班', orderId: 'ORD-001', timestamp: '2026-05-12 14:30:00', acknowledged: false },
  { id: 'ALT-002', level: '高', title: '急件订单备货延迟', message: 'PO-2026-051002 快递揽收环节已超时6h，供应商Boeing尚未完成包装', orderId: 'ORD-002', timestamp: '2026-05-12 12:00:00', acknowledged: false },
  { id: 'ALT-003', level: '中', title: '进口清关时效偏差', message: 'PO-2026-051010 进口清关耗时7.2小时，超出标准时效80%', orderId: 'ORD-010', timestamp: '2026-05-12 10:30:00', acknowledged: false },
  { id: 'ALT-004', level: '中', title: '货代提货超时', message: '货代DB Schenker在订单 PO-2026-051010 海外仓发货环节耗时6.5小时，超出标准时效62%', orderId: 'ORD-010', timestamp: '2026-05-12 08:00:00', acknowledged: true },
  { id: 'ALT-005', level: '低', title: '返回件超期提醒', message: 'RO-2026-051003 返回件已超期1天，当前节点: 提货交运', orderId: 'RTO-003', timestamp: '2026-05-11 09:00:00', acknowledged: false },
  { id: 'ALT-006', level: '中', title: '出口报关进度缓慢', message: '订单 PO-2026-051003 出口报关环节已耗时3.8小时，接近标准时效上限', orderId: 'ORD-003', timestamp: '2026-05-11 06:00:00', acknowledged: true },
  { id: 'ALT-007', level: '低', title: '货代数据上传延迟', message: '货代Expeditors在过去24小时内有3笔订单上传单号超时，上传及时率下降至88%', timestamp: '2026-05-11 03:00:00', acknowledged: true },
];

// ==================== KPI DATA ====================
export const KPI_DATA: KPI[] = [
  { label: '平均全链路时效', value: '9.2', unit: '天', trend: 'down', subtitle: '常规订单', cardClass: '', tooltip: '从订单确认到到货验收的平均总时长。目标值≤10天，当前9.2天，已达标。' },
  { label: '在途订单总数', value: 18, unit: '单', trend: 'neutral', subtitle: '含急件/常规/返回件', cardClass: '', tooltip: '当前处于运输过程中的所有订单总数，包括急件订单、常规采购订单和返回件订单。' },
  { label: '在途订单异常率', value: '12', unit: '%', trend: 'down', subtitle: '3条预警/超时', cardClass: 'warning-card', tooltip: '在途订单中状态为预警或超时的订单占比。目标值≤15%，当前12%，已达标。' },
  { label: '准时交付率(OTD)', value: '87', unit: '%', trend: 'up', subtitle: '目标 ≥90%', cardClass: 'success-card', tooltip: 'On Time Delivery：实际到达时间在承诺ETA范围内的订单占比。目标值≥90%，当前87%，接近达标。' },
  { label: '货代上传及时率', value: '92', unit: '%', trend: 'up', subtitle: '5家货代平均', cardClass: 'purple-card', tooltip: '货代在订单各节点按时上传物流轨迹数据的及时率均值。目标值≥90%，当前92%，已达标。' },
];

// ==================== NAV TABS ====================
export const NAV_TABS: TabDef[] = [
  { id: '全链路监控', label: '全链路监控' },
  { id: '订单管理', label: '订单管理' },
  { id: '货代履约', label: '货代履约' },
  { id: '返回件链路', label: '返回件链路' },
];

// ==================== HELPER FUNCTIONS ====================
export function getSupplier(code: string) {
  return SUPPLIERS.find(s => s.code === code);
}

export function getForwarder(code: string) {
  return CARRIERS.find(c => c.code === code);
}

export function getStatusText(status: string) {
  if (status === 'completed') return '已完成';
  if (status === 'overdue') return '超时';
  if (status === 'warning') return '预警';
  return '正常';
}

export function getStatusColor(status: string): string {
  if (status === 'completed') return '#10b981';
  if (status === 'overdue') return '#ef4444';
  if (status === 'warning') return '#f59e0b';
  return '#3b82f6';
}

export function getUrgencyColor(u: string) {
  return u === 'AOG' ? 'text-fuchsia-400 bg-fuchsia-500/20 border-fuchsia-500/30' : u === '返回件' ? 'text-violet-400 bg-violet-500/20 border-violet-500/30' : 'text-sky-400 bg-sky-500/20 border-sky-500/30';
}

// Route category helpers
export function getRouteCategoryLabel(cat: RouteCategory): string {
  const map: Record<RouteCategory, string> = { dom: '国内', a: '海外A-香港中转', b: '海外B-直飞', c: '海外C-快递直达' };
  return map[cat];
}

export function getRouteCategoryColor(cat: RouteCategory): string {
  const map: Record<RouteCategory, string> = { dom: '#2ed573', a: '#00d4aa', b: '#1e90ff', c: '#ffa502' };
  return map[cat];
}

export function getRouteCategoryBg(cat: RouteCategory): string {
  const map: Record<RouteCategory, string> = { dom: 'rgba(46,213,115,0.15)', a: 'rgba(0,212,170,0.15)', b: 'rgba(30,144,255,0.15)', c: 'rgba(255,165,2,0.15)' };
  return map[cat];
}

// 计算某个订单在指定里程碑下的实际耗时（该里程碑覆盖的原子节点 actualHours 之和）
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

// 里程碑固定基准 SLA（跨所有包含该里程碑的线路取平均，不随筛选条件变化）
export function getBaseMilestoneSla(msId: MilestoneId): number {
  const routes: RouteCategory[] = ['dom', 'a', 'b', 'c'];
  const values: number[] = [];
  for (const route of routes) {
    const nodes = getRouteNodes(route);
    const msSla = nodes.filter(n => n.milestone === msId).reduce((sum, n) => sum + n.normalHours, 0);
    if (msSla > 0) values.push(msSla);
  }
  return values.length > 0 ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;
}

// 预计算的里程碑固定基准 SLA 常量
export const MILESTONE_BASE_SLA: Record<MilestoneId, number> = {
  shipped: getBaseMilestoneSla('shipped'),
  collection: getBaseMilestoneSla('collection'),
  mainline: getBaseMilestoneSla('mainline'),
  transit: getBaseMilestoneSla('transit'),
  clearance: getBaseMilestoneSla('clearance'),
  delivered: getBaseMilestoneSla('delivered'),
};

// ==================== MILESTONE STATISTICS ====================
export function generateMilestoneStats(orders: Order[]): MilestoneStats[] {
  const milestoneOrder = ['shipped', 'collection', 'mainline', 'transit', 'clearance', 'delivered'] as MilestoneId[];
  const milestoneNames: Record<MilestoneId | 'all', string> = {
    shipped: '已发货',
    collection: '头程集货',
    mainline: '干线运输',
    transit: '中转',
    clearance: '清关+末端',
    delivered: '已签收',
    all: '全链路汇总',
  };

  // Calculate per-milestone stats
  const perMilestone = milestoneOrder.map(msId => {
    const msOrders = orders.filter(o => o.milestone === msId);
    const totalOrders = msOrders.length;
    // 固定基准 SLA（不随订单筛选变化）
    const baseSla = MILESTONE_BASE_SLA[msId];
    // 超时判定：该 milestone 实际耗时 > 固定基准 SLA
    const overdueOrders = msOrders.filter(o => {
      const msActual = getMilestoneActualHours(o, msId);
      return msActual > baseSla;
    }).length;
    const avgDelay = totalOrders > 0
      ? Math.round(msOrders.reduce((sum, o) => {
          const msActual = getMilestoneActualHours(o, msId);
          return sum + Math.max(0, msActual - baseSla);
        }, 0) / totalOrders * 10) / 10
      : 0;
    const overdueRate = totalOrders > 0
      ? Math.round((overdueOrders / totalOrders) * 1000) / 10
      : 0;
    const onTimeRate = totalOrders > 0
      ? Math.round(((totalOrders - overdueOrders) / totalOrders) * 1000) / 10
      : 0;

    return {
      milestoneId: msId,
      milestoneName: milestoneNames[msId],
      totalOrders,
      overdueOrders,
      overdueRate,
      slaHours: baseSla,
      avgDelayHours: avgDelay,
      onTimeRate,
    };
  });

  // Calculate overall stats（全链路汇总保持全链路 SLA 平均值）
  const totalOrders = orders.length;
  const overdueOrders = orders.filter(o => o.elapsedHours > o.totalSlaHours).length;
  const avgSla = totalOrders > 0
    ? Math.round(orders.reduce((sum, o) => sum + o.totalSlaHours, 0) / totalOrders)
    : 0;
  const avgDelay = totalOrders > 0
    ? Math.round(orders.reduce((sum, o) => sum + Math.max(0, o.elapsedHours - o.totalSlaHours), 0) / totalOrders * 10) / 10
    : 0;
  const overdueRate = totalOrders > 0
    ? Math.round((overdueOrders / totalOrders) * 1000) / 10
    : 0;
  const onTimeRate = totalOrders > 0
    ? Math.round(((totalOrders - overdueOrders) / totalOrders) * 1000) / 10
    : 0;

  const overall: MilestoneStats = {
    milestoneId: 'all',
    milestoneName: milestoneNames.all,
    totalOrders,
    overdueOrders,
    overdueRate,
    slaHours: avgSla,
    avgDelayHours: avgDelay,
    onTimeRate,
  };

  return [overall, ...perMilestone];
}

// ==================== TIME RANGE FILTER ====================
export function filterOrdersByTimeRange(orders: Order[], range: TimeRangeValue): Order[] {
  const now = new Date('2026-05-18');
  const start = new Date(now);
  
  if (range === 'today') {
    start.setHours(0, 0, 0, 0);
  } else if (range === 'week') {
    start.setDate(now.getDate() - 7);
  } else if (range === 'month') {
    start.setMonth(now.getMonth() - 1);
  } else if (range === 'quarter') {
    start.setMonth(now.getMonth() - 3);
  }
  
  return orders.filter(o => {
    const orderDate = new Date(o.createdAt);
    return orderDate >= start && orderDate <= now;
  });
}

// ==================== NODE STATISTICS ====================
export function generateNodeStats(
  orders: Order[],
  category: RouteCategory,
  isAog: boolean | null = null,
): NodeStats[] {
  const nodes = getRouteNodes(category);
  
  return nodes.map((node, idx) => {
    // Filter orders that have reached this node
    const relevantOrders = orders.filter(o => {
      if (o.routeCategory !== category) return false;
      if (isAog !== null) {
        const orderIsAog = o.urgency === 'AOG';
        if (orderIsAog !== isAog) return false;
      }
      // Order has reached or passed this node
      return o.node > idx || (o.node === idx + 1 && o.nodeActualHours[idx] !== null);
    });
    
    const totalOrders = relevantOrders.length;
    
    if (totalOrders === 0) {
      return {
        nodeId: node.id,
        nodeName: node.name,
        nodeNameEn: node.nameEn,
        milestone: node.milestone,
        slaHours: node.normalHours,
        aogHours: node.aogHours,
        totalOrders: 0,
        overdueOrders: 0,
        overdueRate: 0,
        avgDelayHours: 0,
        avgActualHours: 0,
        onTimeRate: 0,
      };
    }
    
    // Calculate metrics for completed/current nodes
    let totalDelay = 0;
    let totalActual = 0;
    let overdueCount = 0;
    let completedCount = 0;
    
    relevantOrders.forEach(o => {
      const actual = o.nodeActualHours[idx];
      const isOverdue = o.nodeOverdue[idx];
      const sla = o.urgency === 'AOG' ? node.aogHours : node.normalHours;
      
      if (actual !== null) {
        totalActual += actual;
        totalDelay += Math.max(0, actual - sla);
        if (isOverdue) overdueCount++;
        completedCount++;
      }
    });
    
    const avgActual = completedCount > 0 ? Math.round((totalActual / completedCount) * 10) / 10 : 0;
    const avgDelay = completedCount > 0 ? Math.round((totalDelay / completedCount) * 10) / 10 : 0;
    const overdueRate = totalOrders > 0 ? Math.round((overdueCount / totalOrders) * 1000) / 10 : 0;
    const onTimeRate = totalOrders > 0 ? Math.round(((totalOrders - overdueCount) / totalOrders) * 1000) / 10 : 0;
    
    return {
      nodeId: node.id,
      nodeName: node.name,
      nodeNameEn: node.nameEn,
      milestone: node.milestone,
      slaHours: node.normalHours,
      aogHours: node.aogHours,
      totalOrders,
      overdueOrders: overdueCount,
      overdueRate,
      avgDelayHours: avgDelay,
      avgActualHours: avgActual,
      onTimeRate,
    };
  });
}
