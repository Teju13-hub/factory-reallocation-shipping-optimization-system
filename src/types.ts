/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface OrderRecord {
  rowId: number;
  orderId: string;
  orderDate: string;
  shipDate: string;
  shipMode: 'Standard' | 'Second Class' | 'Express' | 'Overnight';
  customerId: string;
  countryRegion: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  division: 'Chocolate' | 'Sugar' | 'Other';
  region: 'East' | 'Midwest' | 'South' | 'West';
  productId: string;
  productName: string;
  sales: number;
  units: number;
  grossProfit: number;
  cost: number;
  leadTimeDays: number;
  // Metadata for analytical analysis
  currentFactory: string;
  shippingDistanceMiles: number;
}

export interface Factory {
  name: string;
  latitude: number;
  longitude: number;
  operatingCostFactor: number; // multiplier on cost
}

export interface ProductConfig {
  division: 'Chocolate' | 'Sugar' | 'Other';
  productName: string;
  defaultFactory: string;
  baseCostPerUnit: number;
  weightOz: number;
}

export interface ModelMetrics {
  name: string;
  rmse: number;
  mae: number;
  r2: number;
}

export interface RouteCluster {
  id: string;
  origin: string;
  destinationRegion: 'East' | 'Midwest' | 'South' | 'West';
  avgLeadTime: number;
  avgDistance: number;
  count: number;
  status: 'Fast' | 'Normal' | 'Slow' | 'Congested';
}

export interface ReassignmentRecommendation {
  id: string;
  productName: string;
  division: 'Chocolate' | 'Sugar' | 'Other';
  currentFactory: string;
  recommendedFactory: string;
  leadTimeReductionPercent: number;
  profitImpactDollars: number;
  confidenceScore: number; // 0-100
  stability: 'High' | 'Moderate' | 'Low';
  coverage: number; // % of regional sales affected
  reason: string;
}

export interface SimulationResult {
  productName: string;
  factoryName: string;
  avgLeadTimeDays: number;
  totalCost: number;
  totalProfit: number;
  marginPercent: number;
  carbonEmissionsKg: number;
}

export interface ShapleyContribution {
  featureName: string;
  contributionValue: number; // positive or negative influence on lead time (days)
  description: string;
}

export interface ShapleyExplanation {
  productName: string;
  recommendedFactory: string;
  baseValue: number;
  optimizedValue: number;
  contributions: ShapleyContribution[];
}

export interface MonteCarloRiskProfile {
  iterations: number;
  delayProbability: number; // probability lead times exceed 5 days
  avgLeadTime: number;
  p10: number; // 10th percentile (best case)
  p50: number; // median
  p90: number; // 90th percentile (worst case)
  valueAtRisk: number; // worst-case shipping delay cost premium in dollars
}

export interface DemandForecastPoint {
  weekLabel: string;
  historicalDemand: number;
  predictedDemand: number;
  upperConfidence: number;
  lowerConfidence: number;
  safetyStockRecommend: number;
}

export interface LogisticsAlert {
  id: string;
  level: 'info' | 'warning' | 'danger';
  title: string;
  description: string;
  timestamp: string;
}


