/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { OrderRecord, Factory, ProductConfig } from './types';

export const FACTORIES: Record<string, Factory> = {
  "Lot's O' Nuts": { name: "Lot's O' Nuts", latitude: 32.881893, longitude: -111.768036, operatingCostFactor: 0.95 },
  "Wicked Choccy's": { name: "Wicked Choccy's", latitude: 32.076176, longitude: -81.088371, operatingCostFactor: 1.05 },
  "Sugar Shack": { name: "Sugar Shack", latitude: 48.11914, longitude: -96.18115, operatingCostFactor: 0.90 },
  "Secret Factory": { name: "Secret Factory", latitude: 41.446333, longitude: -90.565487, operatingCostFactor: 1.00 },
  "The Other Factory": { name: "The Other Factory", latitude: 35.1175, longitude: -89.971107, operatingCostFactor: 0.98 }
};

export const PRODUCT_CATALOG: ProductConfig[] = [
  { division: 'Chocolate', productName: 'Wonka Bar - Nutty Crunch Surprise', defaultFactory: "Lot's O' Nuts", baseCostPerUnit: 1.80, weightOz: 3.5 },
  { division: 'Chocolate', productName: 'Wonka Bar - Fudge Mallows', defaultFactory: "Lot's O' Nuts", baseCostPerUnit: 1.60, weightOz: 4.0 },
  { division: 'Chocolate', productName: 'Wonka Bar -Scrumdiddlyumptious', defaultFactory: "Lot's O' Nuts", baseCostPerUnit: 2.20, weightOz: 4.5 },
  { division: 'Chocolate', productName: 'Wonka Bar - Milk Chocolate', defaultFactory: "Wicked Choccy's", baseCostPerUnit: 1.20, weightOz: 3.0 },
  { division: 'Chocolate', productName: 'Wonka Bar - Triple Dazzle Caramel', defaultFactory: "Wicked Choccy's", baseCostPerUnit: 1.90, weightOz: 3.8 },
  { division: 'Sugar', productName: 'Laffy Taffy', defaultFactory: "Sugar Shack", baseCostPerUnit: 0.50, weightOz: 1.2 },
  { division: 'Sugar', productName: 'SweeTARTS', defaultFactory: "Sugar Shack", baseCostPerUnit: 0.65, weightOz: 1.5 },
  { division: 'Sugar', productName: 'Nerds', defaultFactory: "Sugar Shack", baseCostPerUnit: 0.40, weightOz: 1.0 },
  { division: 'Sugar', productName: 'Fun Dip', defaultFactory: "Sugar Shack", baseCostPerUnit: 0.35, weightOz: 0.8 },
  { division: 'Other', productName: 'Fizzy Lifting Drinks', defaultFactory: "Sugar Shack", baseCostPerUnit: 1.10, weightOz: 12.0 },
  { division: 'Sugar', productName: 'Everlasting Gobstopper', defaultFactory: "Secret Factory", baseCostPerUnit: 0.80, weightOz: 2.0 },
  { division: 'Sugar', productName: 'Hair Toffee', defaultFactory: "The Other Factory", baseCostPerUnit: 0.95, weightOz: 2.5 },
  { division: 'Other', productName: 'Lickable Wallpaper', defaultFactory: "Secret Factory", baseCostPerUnit: 3.50, weightOz: 8.0 },
  { division: 'Other', productName: 'Wonka Gum', defaultFactory: "Secret Factory", baseCostPerUnit: 0.30, weightOz: 0.5 },
  { division: 'Other', productName: 'Kazookles', defaultFactory: "The Other Factory", baseCostPerUnit: 0.75, weightOz: 1.8 }
];

export const REGIONS = {
  'East': {
    latitude: 40.7128,
    longitude: -74.0060,
    representativeCity: 'New York',
    state: 'NY',
    cities: ['New York', 'Boston', 'Philadelphia', 'Newark', 'Hartford', 'Portland'],
    states: ['NY', 'MA', 'PA', 'NJ', 'CT', 'ME'],
    congestionFactor: 1.3
  },
  'Midwest': {
    latitude: 41.8781,
    longitude: -87.6298,
    representativeCity: 'Chicago',
    state: 'IL',
    cities: ['Chicago', 'Detroit', 'Minneapolis', 'Cleveland', 'Milwaukee', 'Indianapolis'],
    states: ['IL', 'MI', 'MN', 'OH', 'WI', 'IN'],
    congestionFactor: 0.9
  },
  'South': {
    latitude: 32.7767,
    longitude: -96.7970,
    representativeCity: 'Dallas',
    state: 'TX',
    cities: ['Dallas', 'Atlanta', 'Miami', 'Houston', 'Nashville', 'Charlotte'],
    states: ['TX', 'GA', 'FL', 'NC', 'TN', 'SC'],
    congestionFactor: 1.1
  },
  'West': {
    latitude: 34.0522,
    longitude: -118.2437,
    representativeCity: 'Los Angeles',
    state: 'CA',
    cities: ['Los Angeles', 'Seattle', 'San Francisco', 'Phoenix', 'Denver', 'Portland'],
    states: ['CA', 'WA', 'AZ', 'CO', 'OR', 'UT'],
    congestionFactor: 1.0
  }
};

export function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3958.8; // Radius of Earth in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// Helper to generate a date range
function randomDate(start: Date, end: Date): { orderDate: string; shipDateStr: string; leadTime: number; shipMode: 'Standard' | 'Second Class' | 'Express' | 'Overnight' } {
  const d = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  
  // Decide ship mode
  const r = Math.random();
  let shipMode: 'Standard' | 'Second Class' | 'Express' | 'Overnight' = 'Standard';
  let baseDays = 5;
  if (r < 0.1) {
    shipMode = 'Overnight';
    baseDays = 1;
  } else if (r < 0.25) {
    shipMode = 'Express';
    baseDays = 2;
  } else if (r < 0.5) {
    shipMode = 'Second Class';
    baseDays = 3;
  }
  
  return {
    orderDate: d.toISOString().split('T')[0],
    shipMode,
    leadTime: baseDays, // We'll compute the actual lead time after mapping distance
    shipDateStr: ''
  };
}

export function generateOrders(count = 500): OrderRecord[] {
  const orders: OrderRecord[] = [];
  const startDate = new Date('2025-01-01');
  const endDate = new Date('2026-06-30');
  
  const productConfigs = PRODUCT_CATALOG;
  const regionNames = Object.keys(REGIONS) as ('East' | 'Midwest' | 'South' | 'West')[];

  for (let i = 1; i <= count; i++) {
    // Select Product
    const product = productConfigs[Math.floor(Math.random() * productConfigs.length)];
    const factory = FACTORIES[product.defaultFactory];
    
    // Select Customer Region
    const regionName = regionNames[Math.floor(Math.random() * regionNames.length)];
    const regionInfo = REGIONS[regionName];
    
    // Select City & State
    const cityIdx = Math.floor(Math.random() * regionInfo.cities.length);
    const city = regionInfo.cities[cityIdx];
    const stateProvince = regionInfo.states[cityIdx] || regionInfo.state;
    
    // Compute distance
    const dist = haversineDistance(factory.latitude, factory.longitude, regionInfo.latitude, regionInfo.longitude);
    
    // Select Date & Ship Mode
    const dateMeta = randomDate(startDate, endDate);
    
    // Calculate realistic lead time:
    // 1. Base days for ship mode
    // 2. Extra days for distance (roughly 1 day per 450 miles)
    // 3. Congestion multipliers
    // 4. Random manufacturing / warehouse backlog noise
    let baseDays = 5;
    if (dateMeta.shipMode === 'Overnight') baseDays = 1;
    else if (dateMeta.shipMode === 'Express') baseDays = 2;
    else if (dateMeta.shipMode === 'Second Class') baseDays = 3.5;
    
    const distanceDays = dist / 400; // ~1 day per 400 miles
    const congestion = regionInfo.congestionFactor;
    const noise = (Math.random() * 1.5) - 0.5; // -0.5 to +1.0 day
    
    let leadTime = Math.ceil((baseDays + distanceDays) * congestion + noise);
    if (leadTime < 1) leadTime = 1;
    if (dateMeta.shipMode === 'Overnight' && leadTime > 3) leadTime = Math.random() < 0.2 ? 2 : 1; // Cap overnight times
    
    // Calculate shipping date
    const orderD = new Date(dateMeta.orderDate);
    const shipD = new Date(orderD);
    shipD.setDate(shipD.getDate() + leadTime);
    const shipDate = shipD.toISOString().split('T')[0];
    
    // Financial Metrics
    const units = Math.floor(Math.random() * 80) + 10; // 10 to 90 units
    const baseUnitCost = product.baseCostPerUnit * factory.operatingCostFactor;
    
    // Shipping cost scales with distance, weight and ship mode
    const weightPerUnit = product.weightOz / 16; // oz to lbs
    const totalWeight = units * weightPerUnit;
    
    let shipCostPerLb = 0.15; // standard
    if (dateMeta.shipMode === 'Second Class') shipCostPerLb = 0.25;
    else if (dateMeta.shipMode === 'Express') shipCostPerLb = 0.50;
    else if (dateMeta.shipMode === 'Overnight') shipCostPerLb = 1.20;
    
    // Base shipping cost proportional to distance and weight
    const shippingCost = (dist * 0.001) + (totalWeight * shipCostPerLb) + 5;
    
    // Cost to manufacture
    const manufacturingCost = units * baseUnitCost;
    const totalCost = manufacturingCost + shippingCost;
    
    // Selling price: high mark-up since Nassau Candy is a distributor (e.g. 50% to 150% markups)
    const markup = 1.5 + (Math.random() * 0.5); // 1.5 to 2.0x cost
    const sales = Math.round(manufacturingCost * markup + shippingCost * 1.1 * 100) / 100;
    const grossProfit = Math.round((sales - totalCost) * 100) / 100;
    
    orders.push({
      rowId: i,
      orderId: `NC-${2025 + Math.floor(Math.random() * 2)}-${100000 + i}`,
      orderDate: dateMeta.orderDate,
      shipDate,
      shipMode: dateMeta.shipMode,
      customerId: `CUST-${1000 + Math.floor(Math.random() * 8999)}`,
      countryRegion: 'United States',
      city,
      stateProvince,
      postalCode: `${Math.floor(Math.random() * 89999) + 10000}`,
      division: product.division,
      region: regionName,
      productId: `PROD-${product.division[0]}${100 + Math.floor(Math.random() * 900)}`,
      productName: product.productName,
      sales,
      units,
      grossProfit,
      cost: totalCost,
      leadTimeDays: leadTime,
      currentFactory: product.defaultFactory,
      shippingDistanceMiles: dist
    });
  }
  
  return orders;
}
