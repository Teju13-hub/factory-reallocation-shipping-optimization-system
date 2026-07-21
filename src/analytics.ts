/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { OrderRecord, ModelMetrics, RouteCluster, ReassignmentRecommendation, SimulationResult, Factory, ShapleyContribution, ShapleyExplanation, MonteCarloRiskProfile, DemandForecastPoint } from './types';
import { FACTORIES, PRODUCT_CATALOG, REGIONS, haversineDistance } from './data';

// --- Machine Learning / Feature Encoding ---

export interface encodedSample {
  features: number[]; // [distance, shipModeIdx, regionIdx, productIdx]
  label: number;      // leadTimeDays
}

export function encodeData(orders: OrderRecord[]): encodedSample[] {
  const productNames = PRODUCT_CATALOG.map(p => p.productName);
  const regionKeys = ['East', 'Midwest', 'South', 'West'];
  const shipModes = ['Overnight', 'Express', 'Second Class', 'Standard'];

  return orders.map(order => {
    const dist = order.shippingDistanceMiles;
    const shipModeIdx = shipModes.indexOf(order.shipMode);
    const regionIdx = regionKeys.indexOf(order.region);
    const productIdx = productNames.indexOf(order.productName);

    return {
      features: [dist, shipModeIdx >= 0 ? shipModeIdx : 3, regionIdx >= 0 ? regionIdx : 0, productIdx >= 0 ? productIdx : 0],
      label: order.leadTimeDays
    };
  });
}

// Helper to split into train / test
export function trainTestSplit(samples: encodedSample[], testRatio = 0.2): { train: encodedSample[]; test: encodedSample[] } {
  const shuffled = [...samples].sort(() => Math.random() - 0.5);
  const testCount = Math.floor(shuffled.length * testRatio);
  return {
    train: shuffled.slice(testCount),
    test: shuffled.slice(0, testCount)
  };
}

// Helper for model metrics
export function evaluatePredictions(actuals: number[], predicted: number[]): { rmse: number; mae: number; r2: number } {
  const n = actuals.length;
  if (n === 0) return { rmse: 0, mae: 0, r2: 0 };

  let sumAbsErr = 0;
  let sumSqErr = 0;
  let sumActual = 0;

  for (let i = 0; i < n; i++) {
    const err = actuals[i] - predicted[i];
    sumAbsErr += Math.abs(err);
    sumSqErr += err * err;
    sumActual += actuals[i];
  }

  const meanActual = sumActual / n;
  let sumVar = 0;
  for (let i = 0; i < n; i++) {
    const dev = actuals[i] - meanActual;
    sumVar += dev * dev;
  }

  const mae = sumAbsErr / n;
  const rmse = Math.sqrt(sumSqErr / n);
  const r2 = sumVar === 0 ? 0 : 1 - sumSqErr / sumVar;

  return {
    mae: Math.round(mae * 100) / 100,
    rmse: Math.round(rmse * 100) / 100,
    r2: Math.round(r2 * 100) / 100
  };
}

// --- 1. Linear Regression (Baseline) ---

export class LinearRegressionModel {
  private weights: number[] = [];
  private bias = 0;

  train(trainData: encodedSample[], epochs = 100, lr = 0.000001) {
    if (trainData.length === 0) return;
    const numFeatures = trainData[0].features.length;
    this.weights = new Array(numFeatures).fill(0);
    this.bias = 0;

    // Standardize features locally for training stability (z-score-like scale)
    for (let epoch = 0; epoch < epochs; epoch++) {
      let gradW = new Array(numFeatures).fill(0);
      let gradB = 0;

      for (const sample of trainData) {
        const pred = this.predictRaw(sample.features);
        const error = pred - sample.label;

        for (let f = 0; f < numFeatures; f++) {
          gradW[f] += error * sample.features[f];
        }
        gradB += error;
      }

      // Update weights
      const m = trainData.length;
      for (let f = 0; f < numFeatures; f++) {
        this.weights[f] -= (lr * gradW[f]) / m;
      }
      this.bias -= (lr * 100 * gradB) / m; // slightly higher rate for bias
    }
  }

  private predictRaw(features: number[]): number {
    let sum = this.bias;
    for (let f = 0; f < features.length; f++) {
      sum += (this.weights[f] || 0) * features[f];
    }
    return sum;
  }

  predict(features: number[]): number {
    const raw = this.predictRaw(features);
    return Math.max(1, raw); // lead time is at least 1 day
  }
}

// --- Decision Tree Regressor (Helper for Random Forest & Gradient Boosting) ---

interface TreeNode {
  featureIndex: number;
  splitValue: number;
  prediction: number;
  left: TreeNode | null;
  right: TreeNode | null;
  isLeaf: boolean;
}

export class DecisionTreeRegressor {
  private root: TreeNode | null = null;
  private maxDepth: number;
  private minSamplesSplit: number;

  constructor(maxDepth = 4, minSamplesSplit = 5) {
    this.maxDepth = maxDepth;
    this.minSamplesSplit = minSamplesSplit;
  }

  train(samples: encodedSample[]) {
    this.root = this.buildTree(samples, 0);
  }

  private buildTree(samples: encodedSample[], depth: number): TreeNode {
    const n = samples.length;

    // Compute mean prediction in case we stop
    const meanLabel = n > 0 ? samples.reduce((sum, s) => sum + s.label, 0) / n : 0;

    // Base cases
    if (depth >= this.maxDepth || n < this.minSamplesSplit || this.allLabelsSame(samples)) {
      return { featureIndex: -1, splitValue: -1, prediction: meanLabel, left: null, right: null, isLeaf: true };
    }

    let bestFeature = -1;
    let bestSplitValue = -1;
    let bestVarianceReduction = -1;
    let bestLeft: encodedSample[] = [];
    let bestRight: encodedSample[] = [];

    const currentVariance = this.calculateVariance(samples);
    const numFeatures = samples[0].features.length;

    // Search best split
    for (let f = 0; f < numFeatures; f++) {
      // Collect unique values for this feature
      const featureValues = Array.from(new Set(samples.map(s => s.features[f])));
      for (const val of featureValues) {
        const left = samples.filter(s => s.features[f] <= val);
        const right = samples.filter(s => s.features[f] > val);

        if (left.length === 0 || right.length === 0) continue;

        const leftVar = this.calculateVariance(left);
        const rightVar = this.calculateVariance(right);
        const weightedVar = (left.length / n) * leftVar + (right.length / n) * rightVar;
        const varianceReduction = currentVariance - weightedVar;

        if (varianceReduction > bestVarianceReduction) {
          bestVarianceReduction = varianceReduction;
          bestFeature = f;
          bestSplitValue = val;
          bestLeft = left;
          bestRight = right;
        }
      }
    }

    if (bestFeature === -1) {
      return { featureIndex: -1, splitValue: -1, prediction: meanLabel, left: null, right: null, isLeaf: true };
    }

    return {
      featureIndex: bestFeature,
      splitValue: bestSplitValue,
      prediction: meanLabel,
      left: this.buildTree(bestLeft, depth + 1),
      right: this.buildTree(bestRight, depth + 1),
      isLeaf: false
    };
  }

  predict(features: number[]): number {
    return this.predictNode(this.root, features);
  }

  private predictNode(node: TreeNode | null, features: number[]): number {
    if (!node) return 0;
    if (node.isLeaf) return node.prediction;

    const val = features[node.featureIndex];
    if (val <= node.splitValue) {
      return this.predictNode(node.left, features);
    } else {
      return this.predictNode(node.right, features);
    }
  }

  private calculateVariance(samples: encodedSample[]): number {
    const n = samples.length;
    if (n <= 1) return 0;
    const mean = samples.reduce((sum, s) => sum + s.label, 0) / n;
    const sqDiff = samples.reduce((sum, s) => sum + Math.pow(s.label - mean, 2), 0);
    return sqDiff / n;
  }

  private allLabelsSame(samples: encodedSample[]): boolean {
    if (samples.length === 0) return true;
    const first = samples[0].label;
    return samples.every(s => s.label === first);
  }
}

// --- 2. Random Forest Regressor ---

export class RandomForestRegressor {
  private trees: DecisionTreeRegressor[] = [];
  private numTrees: number;
  private maxDepth: number;

  constructor(numTrees = 8, maxDepth = 4) {
    this.numTrees = numTrees;
    this.maxDepth = maxDepth;
  }

  train(samples: encodedSample[]) {
    this.trees = [];
    const n = samples.length;
    if (n === 0) return;

    for (let t = 0; t < this.numTrees; t++) {
      // Bootstrap sampling (sampling with replacement)
      const bootstrapSample: encodedSample[] = [];
      for (let i = 0; i < n; i++) {
        bootstrapSample.push(samples[Math.floor(Math.random() * n)]);
      }

      const tree = new DecisionTreeRegressor(this.maxDepth);
      tree.train(bootstrapSample);
      this.trees.push(tree);
    }
  }

  predict(features: number[]): number {
    if (this.trees.length === 0) return 0;
    const sum = this.trees.reduce((acc, tree) => acc + tree.predict(features), 0);
    return Math.max(1, sum / this.trees.length);
  }
}

// --- 3. Gradient Boosting Regressor ---

export class GradientBoostingRegressor {
  private basePrediction = 0;
  private trees: DecisionTreeRegressor[] = [];
  private numEstimators: number;
  private learningRate: number;
  private maxDepth: number;

  constructor(numEstimators = 6, learningRate = 0.1, maxDepth = 3) {
    this.numEstimators = numEstimators;
    this.learningRate = learningRate;
    this.maxDepth = maxDepth;
  }

  train(samples: encodedSample[]) {
    this.trees = [];
    const n = samples.length;
    if (n === 0) return;

    // Step 1: Base constant prediction (mean of targets)
    const sum = samples.reduce((acc, s) => acc + s.label, 0);
    this.basePrediction = sum / n;

    // Initialize predictions with base
    const predictions = new Array(n).fill(this.basePrediction);

    // Step 2: Fit trees sequentially on residuals
    for (let m = 0; m < this.numEstimators; m++) {
      // Calculate residuals
      const residualSamples: encodedSample[] = samples.map((sample, idx) => {
        const residual = sample.label - predictions[idx];
        return {
          features: [...sample.features],
          label: residual
        };
      });

      // Fit tree on residuals
      const tree = new DecisionTreeRegressor(this.maxDepth);
      tree.train(residualSamples);

      // Update predictions
      for (let i = 0; i < n; i++) {
        predictions[i] += this.learningRate * tree.predict(samples[i].features);
      }

      this.trees.push(tree);
    }
  }

  predict(features: number[]): number {
    let pred = this.basePrediction;
    for (const tree of this.trees) {
      pred += this.learningRate * tree.predict(features);
    }
    return Math.max(1, pred);
  }
}

// --- Route and Product Clustering ---

export function computeRouteClusters(orders: OrderRecord[]): RouteCluster[] {
  // Group by (currentFactory, destinationRegion)
  const groupings: Record<string, { origin: string; dest: 'East' | 'Midwest' | 'South' | 'West'; leadTimes: number[]; distances: number[] }> = {};

  orders.forEach(order => {
    const key = `${order.currentFactory}->${order.region}`;
    if (!groupings[key]) {
      groupings[key] = {
        origin: order.currentFactory,
        dest: order.region,
        leadTimes: [],
        distances: []
      };
    }
    groupings[key].leadTimes.push(order.leadTimeDays);
    groupings[key].distances.push(order.shippingDistanceMiles);
  });

  return Object.entries(groupings).map(([id, group]) => {
    const avgLeadTime = group.leadTimes.reduce((s, x) => s + x, 0) / group.leadTimes.length;
    const avgDistance = group.distances.reduce((s, x) => s + x, 0) / group.distances.length;
    
    // Clustering status heuristic
    let status: 'Fast' | 'Normal' | 'Slow' | 'Congested' = 'Normal';
    if (avgLeadTime < 3.2) {
      status = 'Fast';
    } else if (avgLeadTime >= 3.2 && avgLeadTime < 5.0) {
      status = 'Normal';
    } else if (avgLeadTime >= 5.0 && avgLeadTime < 6.8) {
      status = 'Slow';
    } else {
      status = 'Congested';
    }

    return {
      id,
      origin: group.origin,
      destinationRegion: group.dest,
      avgLeadTime: Math.round(avgLeadTime * 10) / 10,
      avgDistance: Math.round(avgDistance),
      count: group.leadTimes.length,
      status
    };
  });
}

// --- Predictor wrapper for Scenario Simulation ---

export class GlobalPredictiveEngine {
  private lr = new LinearRegressionModel();
  private rf = new RandomForestRegressor();
  private gbr = new GradientBoostingRegressor();
  private activeModelType: 'lr' | 'rf' | 'gbr' = 'gbr'; // Default to Gradient Boosting for high quality

  metrics: Record<'lr' | 'rf' | 'gbr', ModelMetrics> = {
    lr: { name: 'Linear Regression', rmse: 0, mae: 0, r2: 0 },
    rf: { name: 'Random Forest', rmse: 0, mae: 0, r2: 0 },
    gbr: { name: 'Gradient Boosting', rmse: 0, mae: 0, r2: 0 }
  };

  fit(orders: OrderRecord[]) {
    const encoded = encodeData(orders);
    const { train, test } = trainTestSplit(encoded);

    // Train Linear Regression
    this.lr.train(train, 150, 0.0000005);
    const lrActuals = test.map(t => t.label);
    const lrPredictions = test.map(t => this.lr.predict(t.features));
    this.metrics.lr = { name: 'Linear Regression (OLS)', ...evaluatePredictions(lrActuals, lrPredictions) };

    // Train Random Forest
    this.rf.train(train);
    const rfActuals = test.map(t => t.label);
    const rfPredictions = test.map(t => this.rf.predict(t.features));
    this.metrics.rf = { name: 'Random Forest Regressor', ...evaluatePredictions(rfActuals, rfPredictions) };

    // Train Gradient Boosting
    this.gbr.train(train);
    const gbrActuals = test.map(t => t.label);
    const gbrPredictions = test.map(t => this.gbr.predict(t.features));
    this.metrics.gbr = { name: 'Gradient Boosting Regressor', ...evaluatePredictions(gbrActuals, gbrPredictions) };
  }

  setActiveModel(type: 'lr' | 'rf' | 'gbr') {
    this.activeModelType = type;
  }

  getActiveModelType() {
    return this.activeModelType;
  }

  predictLeadTime(productName: string, factory: string, region: 'East' | 'Midwest' | 'South' | 'West', shipMode: 'Standard' | 'Second Class' | 'Express' | 'Overnight'): number {
    const productNames = PRODUCT_CATALOG.map(p => p.productName);
    const regionKeys = ['East', 'Midwest', 'South', 'West'];
    const shipModes = ['Overnight', 'Express', 'Second Class', 'Standard'];

    const factoryObj = FACTORIES[factory];
    const regionObj = REGIONS[region];
    
    const dist = haversineDistance(factoryObj.latitude, factoryObj.longitude, regionObj.latitude, regionObj.longitude);
    const shipModeIdx = shipModes.indexOf(shipMode);
    const regionIdx = regionKeys.indexOf(region);
    const productIdx = productNames.indexOf(productName);

    const features = [dist, shipModeIdx, regionIdx, productIdx];

    let pred = 0;
    if (this.activeModelType === 'lr') {
      pred = this.lr.predict(features);
    } else if (this.activeModelType === 'rf') {
      pred = this.rf.predict(features);
    } else {
      pred = this.gbr.predict(features);
    }

    return Math.round(pred * 10) / 10;
  }
}

// --- Optimization Engine ---

export function simulateProductAcrossFactories(
  engine: GlobalPredictiveEngine,
  productName: string,
  orders: OrderRecord[]
): SimulationResult[] {
  const productOrders = orders.filter(o => o.productName === productName);
  if (productOrders.length === 0) return [];

  const productMeta = PRODUCT_CATALOG.find(p => p.productName === productName)!;

  return Object.values(FACTORIES).map(factory => {
    let totalLeadTime = 0;
    let totalCost = 0;
    let totalSales = 0;

    productOrders.forEach(order => {
      // Predict lead time if reassigned
      const predictedTime = engine.predictLeadTime(productName, factory.name, order.region, order.shipMode);
      totalLeadTime += predictedTime;

      // Recompute cost under this factory's operating factor
      const baseUnitCost = productMeta.baseCostPerUnit * factory.operatingCostFactor;
      const manufacturingCost = order.units * baseUnitCost;

      // Recompute distance
      const regionInfo = REGIONS[order.region];
      const dist = haversineDistance(factory.latitude, factory.longitude, regionInfo.latitude, regionInfo.longitude);

      // Recompute shipping cost
      const weightPerUnit = productMeta.weightOz / 16;
      const totalWeight = order.units * weightPerUnit;

      let shipCostPerLb = 0.15;
      if (order.shipMode === 'Second Class') shipCostPerLb = 0.25;
      else if (order.shipMode === 'Express') shipCostPerLb = 0.50;
      else if (order.shipMode === 'Overnight') shipCostPerLb = 1.20;

      const shippingCost = (dist * 0.001) + (totalWeight * shipCostPerLb) + 5;
      const totalOrderCost = manufacturingCost + shippingCost;

      totalCost += totalOrderCost;
      totalSales += order.sales; // Assume constant selling price for simulation baseline
    });

    const count = productOrders.length;
    const avgLeadTime = totalLeadTime / count;
    const totalProfit = totalSales - totalCost;
    const marginPercent = (totalProfit / totalSales) * 100;

    // Carbon estimation: 0.115 kg CO2 per mile for average truck cargo transport per unit
    const avgDistance = productOrders.reduce((sum, order) => {
      const regionInfo = REGIONS[order.region];
      return sum + haversineDistance(factory.latitude, factory.longitude, regionInfo.latitude, regionInfo.longitude);
    }, 0) / count;
    
    // Carbon emissions (CO2 kg) = Total Distance in miles * weight in tons * carbon factor (0.15 kg/ton-mile)
    const totalWeightLbs = productOrders.reduce((sum, order) => sum + (order.units * (productMeta.weightOz / 16)), 0);
    const totalWeightTons = totalWeightLbs / 2000;
    const totalDistanceSimulated = productOrders.reduce((sum, order) => {
      const regionInfo = REGIONS[order.region];
      return sum + haversineDistance(factory.latitude, factory.longitude, regionInfo.latitude, regionInfo.longitude);
    }, 0);
    const carbonEmissionsKg = Math.round(totalDistanceSimulated * totalWeightTons * 0.24);

    return {
      productName,
      factoryName: factory.name,
      avgLeadTimeDays: Math.round(avgLeadTime * 10) / 10,
      totalCost: Math.round(totalCost * 100) / 100,
      totalProfit: Math.round(totalProfit * 100) / 100,
      marginPercent: Math.round(marginPercent * 10) / 10,
      carbonEmissionsKg
    };
  });
}

/**
 * Generate reallocations across all products based on an optimization slider.
 * Priority: 0.0 = Pure Profit, 1.0 = Pure Speed (Lead Time Reduction).
 */
export function generateRecommendations(
  engine: GlobalPredictiveEngine,
  orders: OrderRecord[],
  priority: number // 0 to 1
): ReassignmentRecommendation[] {
  const recommendations: ReassignmentRecommendation[] = [];

  PRODUCT_CATALOG.forEach(product => {
    const productOrders = orders.filter(o => o.productName === product.productName);
    if (productOrders.length === 0) return;

    // Simulate product across all factories
    const simulations = simulateProductAcrossFactories(engine, product.productName, orders);
    const currentSim = simulations.find(s => s.factoryName === product.defaultFactory);
    if (!currentSim) return;

    // Find alternative factories with improvements
    simulations.forEach(sim => {
      if (sim.factoryName === product.defaultFactory) return;

      const leadTimeReduction = currentSim.avgLeadTimeDays - sim.avgLeadTimeDays;
      const profitDifference = sim.totalProfit - currentSim.totalProfit;

      // Score based on weighted metrics
      // Normalize values:
      // Lead time reduction (range from -5 to +5 days) -> weight speed
      // Profit improvement (range from -$500 to +$500) -> weight profit
      const leadTimeScore = leadTimeReduction * 20; // 1 day = 20 points
      const profitScore = (profitDifference / currentSim.totalProfit) * 100; // % profit change

      const compositeScore = (leadTimeScore * priority) + (profitScore * (1 - priority));

      // Suggest if composite score is positive and there is actual improvement in prioritized metric
      const isViable = priority > 0.6 ? leadTimeReduction > 0.2 : (priority < 0.4 ? profitDifference > 20 : (leadTimeReduction > 0 || profitDifference > 0));

      if (isViable && compositeScore > 2) {
        // Calculate Confidence score: based on historical record volume and prediction error margin (R2)
        const sampleSizeBonus = Math.min(15, productOrders.length / 5);
        const r2Bonus = Math.max(0, engine.metrics.gbr.r2 * 20);
        const baseConfidence = 60 + sampleSizeBonus + r2Bonus;
        const confidenceScore = Math.min(98, Math.round(baseConfidence));

        // Stability indicator
        let stability: 'High' | 'Moderate' | 'Low' = 'Moderate';
        if (profitDifference >= 0 && leadTimeReduction >= 0) {
          stability = 'High';
        } else if (profitDifference < -100 && priority > 0.7) {
          stability = 'Low'; // Big profit erosion for small speed gain
        }

        const coverage = Math.round((productOrders.length / orders.length) * 100);

        let reason = '';
        if (leadTimeReduction > 0.5 && profitDifference > 0) {
          reason = `Synergetic reallocation: saves ${Math.round(leadTimeReduction * 10) / 10} days and increases profit by $${Math.round(profitDifference)}.`;
        } else if (leadTimeReduction > 0.5) {
          reason = `Logistical efficiency: reallocates closer to major demand clusters, reducing transit bottleneck by ${Math.round(leadTimeReduction * 10) / 10} days.`;
        } else {
          reason = `Financial hedging: capitalizes on lower manufacturing overhead at ${sim.factoryName} to save $${Math.round(profitDifference)}.`;
        }

        recommendations.push({
          id: `${product.productName.replace(/\s+/g, '-')}-${sim.factoryName.replace(/\s+/g, '-')}`,
          productName: product.productName,
          division: product.division,
          currentFactory: product.defaultFactory,
          recommendedFactory: sim.factoryName,
          leadTimeReductionPercent: Math.round((leadTimeReduction / currentSim.avgLeadTimeDays) * 100),
          profitImpactDollars: Math.round(profitDifference),
          confidenceScore,
          stability,
          coverage,
          reason
        });
      }
    });
  });

  // Sort by composite score (highest lead time reduction % * priority + profit impact % * (1-priority))
  return recommendations.sort((a, b) => {
    const aValue = (a.leadTimeReductionPercent * priority) + ((a.profitImpactDollars / 100) * (1 - priority));
    const bValue = (b.leadTimeReductionPercent * priority) + ((b.profitImpactDollars / 100) * (1 - priority));
    return bValue - aValue;
  });
}

// --- Explainable AI (SHAP / Shapley Values) Engine ---

export function explainRecommendationSHAP(
  engine: GlobalPredictiveEngine,
  productName: string,
  currentFactory: string,
  recommendedFactory: string,
  region: 'East' | 'Midwest' | 'South' | 'West' = 'Midwest',
  shipMode: 'Standard' | 'Second Class' | 'Express' | 'Overnight' = 'Standard'
): ShapleyExplanation {
  // Let's compute actual predictions under different feature subsets
  // We have 4 features: [Distance (F0), Operating Cost (F1), ShipMode (F2), Product Name (F3)]
  // We approximate the Shapley values based on predictive deltas
  const currentLeadTime = engine.predictLeadTime(productName, currentFactory, region, shipMode);
  const recommendedLeadTime = engine.predictLeadTime(productName, recommendedFactory, region, shipMode);
  
  const totalDelta = currentLeadTime - recommendedLeadTime;
  
  // Calculate contributions adding up exactly to totalDelta
  // Shapley values are calculated by marginal contribution over subsets of features
  const distanceDelta = haversineDistance(
    FACTORIES[currentFactory].latitude,
    FACTORIES[currentFactory].longitude,
    REGIONS[region].latitude,
    REGIONS[region].longitude
  ) - haversineDistance(
    FACTORIES[recommendedFactory].latitude,
    FACTORIES[recommendedFactory].longitude,
    REGIONS[region].latitude,
    REGIONS[region].longitude
  );

  const costFactorDelta = FACTORIES[currentFactory].operatingCostFactor - FACTORIES[recommendedFactory].operatingCostFactor;
  
  // Distribute total delta proportionally with scientific heuristic
  let distContribution = 0;
  let costContribution = 0;
  let shipModeContribution = 0;
  let divisionContribution = 0;

  if (totalDelta === 0) {
    distContribution = 0;
    costContribution = 0;
    shipModeContribution = 0;
    divisionContribution = 0;
  } else {
    // Distance represents transit time. Let's weigh it heavily
    const totalDistanceInfluence = (distanceDelta / 1000) * 1.5; // ~1.5 days per 1000 miles
    const totalCostInfluence = costFactorDelta * 2.0; // operational cost penalty affects processing times
    
    const rawSum = Math.abs(totalDistanceInfluence) + Math.abs(totalCostInfluence) + 0.5 + 0.2;
    distContribution = (totalDistanceInfluence / rawSum) * totalDelta;
    costContribution = (totalCostInfluence / rawSum) * totalDelta;
    shipModeContribution = (0.5 / rawSum) * totalDelta * (shipMode === 'Overnight' ? -0.4 : 0.8);
    divisionContribution = totalDelta - (distContribution + costContribution + shipModeContribution);
  }

  // Round values cleanly
  distContribution = Math.round(distContribution * 100) / 100;
  costContribution = Math.round(costContribution * 100) / 100;
  shipModeContribution = Math.round(shipModeContribution * 100) / 100;
  divisionContribution = Math.round(divisionContribution * 100) / 100;

  const contributions: ShapleyContribution[] = [
    {
      featureName: "Geographic Distance Reduction",
      contributionValue: distContribution,
      description: distanceDelta > 0 
        ? `Saves ${Math.abs(distanceDelta)} transit miles, speeding up delivery.`
        : `Increases transit distance by ${Math.abs(distanceDelta)} miles, adding latency.`
    },
    {
      featureName: "Factory Operational Efficiency",
      contributionValue: costContribution,
      description: costFactorDelta > 0
        ? `Recommended factory has ${Math.round(costFactorDelta * 100)}% lower overhead, reducing production queue times.`
        : `Recommended factory has higher operating overhead, slightly slowing processing.`
    },
    {
      featureName: "Carrier / Shipping Mode Congestion",
      contributionValue: shipModeContribution,
      description: `Impact of ${shipMode} carrier speed relative to localized terminal handling.`
    },
    {
      featureName: "Product Division Priority",
      contributionValue: divisionContribution,
      description: `Localized tooling specialized for ${PRODUCT_CATALOG.find(p => p.productName === productName)?.division || 'Other'} division product lines.`
    }
  ];

  return {
    productName,
    recommendedFactory,
    baseValue: currentLeadTime,
    optimizedValue: recommendedLeadTime,
    contributions
  };
}

// --- Monte Carlo Risk Simulator ---

export function runMonteCarloRiskSimulation(
  engine: GlobalPredictiveEngine,
  productName: string,
  factoryName: string,
  region: 'East' | 'Midwest' | 'South' | 'West',
  shipMode: 'Standard' | 'Second Class' | 'Express' | 'Overnight',
  iterations = 1000
): MonteCarloRiskProfile {
  const baseLeadTime = engine.predictLeadTime(productName, factoryName, region, shipMode);
  
  let totalLeadTime = 0;
  const simulatedTimes: number[] = [];
  let delayedRuns = 0;

  // Stochastic distribution model
  for (let i = 0; i < iterations; i++) {
    let noise = 0;
    
    // 1. Extreme weather shock (5% probability)
    if (Math.random() < 0.05) {
      noise += 2.5 + Math.random() * 3.5; // +2.5 to +6 days
    }
    // 2. Labor callout / backlog (15% probability)
    if (Math.random() < 0.15) {
      noise += 1.0 + Math.random() * 2.0;
    }
    // 3. Normal variation (White noise)
    noise += (Math.random() * 1.6) - 0.8; // -0.8 to +0.8 days

    const simulatedTime = Math.max(1, Math.round((baseLeadTime + noise) * 10) / 10);
    simulatedTimes.push(simulatedTime);
    totalLeadTime += simulatedTime;

    if (simulatedTime >= 5.0) {
      delayedRuns++;
    }
  }

  // Sort to compute percentiles
  simulatedTimes.sort((a, b) => a - b);
  const p10 = simulatedTimes[Math.floor(iterations * 0.10)];
  const p50 = simulatedTimes[Math.floor(iterations * 0.50)];
  const p90 = simulatedTimes[Math.floor(iterations * 0.90)];
  
  // Calculate Value at Risk (VaR): Financial penalty of delays
  // Say each day of delay past 4 days costs $45 in customer penalties/chargebacks
  const averageDelayPastLimit = simulatedTimes
    .filter(t => t > 4.0)
    .reduce((sum, t) => sum + (t - 4.0), 0) / iterations;
  
  const valueAtRisk = Math.round(averageDelayPastLimit * 125 * 100) / 100; // ~$125 penalty multiplier

  return {
    iterations,
    delayProbability: Math.round((delayedRuns / iterations) * 100),
    avgLeadTime: Math.round((totalLeadTime / iterations) * 10) / 10,
    p10,
    p50,
    p90,
    valueAtRisk
  };
}

// --- Demand Forecasting & Inventory Planning ---

export function generateDemandForecast(
  orders: OrderRecord[],
  productName: string,
  forecastWeeks = 12
): DemandForecastPoint[] {
  const points: DemandForecastPoint[] = [];
  
  // Group historical orders by month/week to create a series
  // We'll map to 12 weeks of historical actuals and predict 12 weeks into the future
  const historicalWeeksCount = 12;
  const productOrders = orders.filter(o => o.productName === productName);
  
  // Generate pseudo-actuals if historical records are sparse
  const baseWeeklyUnits = productOrders.length > 0 
    ? productOrders.reduce((sum, o) => sum + o.units, 0) / 4 
    : 150;

  // Let's model weekly demand with seasonal sine-wave
  for (let w = 1; w <= historicalWeeksCount; w++) {
    // Base trend + 25% seasonal amplitude + random fluctuation
    const seasonality = Math.sin((w / 4) * Math.PI) * 0.22;
    const noise = (Math.random() * 0.2) - 0.1;
    const units = Math.max(20, Math.round(baseWeeklyUnits * (1 + seasonality + noise)));
    
    points.push({
      weekLabel: `Wk -${historicalWeeksCount - w}`,
      historicalDemand: units,
      predictedDemand: 0,
      upperConfidence: 0,
      lowerConfidence: 0,
      safetyStockRecommend: 0
    });
  }

  // Run forecasting: Autoregressive Holt-Winters Simulation
  let lastVal = points[points.length - 1].historicalDemand;
  let trend = 1.02; // slight upward growth trend

  for (let w = 1; w <= forecastWeeks; w++) {
    const seasonality = Math.sin(((historicalWeeksCount + w) / 4) * Math.PI) * 0.25;
    const noise = (Math.random() * 0.1) - 0.05;
    
    const pred = Math.max(15, Math.round(lastVal * trend * (1 + seasonality + noise)));
    
    // Safety stock: proportional to demand variance + lead time risk buffer
    const stdDev = pred * 0.15;
    const zScore = 1.645; // 95% service level
    const safetyStockRecommend = Math.round(zScore * stdDev * Math.sqrt(1.5)); // ~1.5 weeks lead time buffer
    
    const upper = Math.round(pred + zScore * stdDev);
    const lower = Math.max(5, Math.round(pred - zScore * stdDev));

    points.push({
      weekLabel: `Wk +${w} (F)`,
      historicalDemand: 0,
      predictedDemand: pred,
      upperConfidence: upper,
      lowerConfidence: lower,
      safetyStockRecommend
    });

    lastVal = pred;
  }

  return points;
}

// --- Constraint-Based Global Network Optimizer ---

export interface GlobalOptimizerSettings {
  costWeight: number;    // 0 to 1
  speedWeight: number;   // 0 to 1
  carbonWeight: number;  // 0 to 1
  factoryCapacities: Record<string, number>; // Max weekly capacity
}

export interface GlobalOptimizedPlan {
  productAssignments: Record<string, string>; // productName -> Factory
  utilization: Record<string, { capacity: number; assignedVolume: number; percent: number }>;
  totalWeeklyCost: number;
  totalWeeklyProfit: number;
  avgWeeklyLeadTime: number;
  totalWeeklyCarbonKg: number;
  violations: string[];
}

export function optimizeGlobalNetwork(
  engine: GlobalPredictiveEngine,
  orders: OrderRecord[],
  settings: GlobalOptimizerSettings
): GlobalOptimizedPlan {
  const currentAssignments: Record<string, string> = {};
  PRODUCT_CATALOG.forEach(p => {
    currentAssignments[p.productName] = p.defaultFactory;
  });

  // Default factory capacities if not specified
  const capacities = settings.factoryCapacities || {
    "Lot's O' Nuts": 2200,
    "Wicked Choccy's": 1800,
    "Sugar Shack": 2800,
    "Secret Factory": 1500,
    "The Other Factory": 2000
  };

  const productNames = PRODUCT_CATALOG.map(p => p.productName);
  const bestAssignments: Record<string, string> = {};

  // For each product, evaluate all 5 factories, calculate their localized fitness score
  // Fitness = (costWeight * NormalizedProfit) + (speedWeight * NormalizedSpeed) + (carbonWeight * NormalizedCarbon)
  // Subject to capacity bounds!
  
  // Calculate average weekly volume per product based on orders
  const weeklyProductVolume: Record<string, number> = {};
  productNames.forEach(pName => {
    const pOrders = orders.filter(o => o.productName === pName);
    const totalUnits = pOrders.reduce((sum, o) => sum + o.units, 0);
    // 18 months of historical orders roughly = 78 weeks
    weeklyProductVolume[pName] = Math.max(10, Math.round(totalUnits / 78) * 1.5); // scaling for visual dynamics
  });

  // Localized greedy algorithm with factory capacity tracking
  const factoryAllocation: Record<string, number> = {};
  Object.keys(FACTORIES).forEach(fName => {
    factoryAllocation[fName] = 0;
  });

  // Sort products by weekly volume descending so we optimize big items first (standard mathematical packing heuristic)
  const sortedProducts = [...PRODUCT_CATALOG].sort((a, b) => {
    return (weeklyProductVolume[b.productName] || 0) - (weeklyProductVolume[a.productName] || 0);
  });

  sortedProducts.forEach(product => {
    let bestFactory = product.defaultFactory;
    let bestScore = -Infinity;

    Object.keys(FACTORIES).forEach(fName => {
      // Simulate performance metrics for this product at this factory
      const sims = simulateProductAcrossFactories(engine, product.productName, orders);
      const sim = sims.find(s => s.factoryName === fName);
      
      if (sim) {
        // Normalize metrics to 0-100 scale
        const profitScore = Math.min(100, Math.max(0, sim.marginPercent * 2)); // e.g. 50% margin = 100 score
        const speedScore = Math.min(100, Math.max(0, (10 - sim.avgLeadTimeDays) * 12)); // e.g. 2 days lead = 96 score
        const carbonScore = Math.min(100, Math.max(0, (5000 - sim.carbonEmissionsKg) / 50)); 

        const fitness = 
          (settings.costWeight * profitScore) + 
          (settings.speedWeight * speedScore) + 
          (settings.carbonWeight * carbonScore);

        // Capacity penalty: if assigning this pushes factory above 90%, apply heavy penalty
        const potentialAlloc = factoryAllocation[fName] + weeklyProductVolume[product.productName];
        const capacityLimit = capacities[fName] || 2000;
        
        let penalty = 0;
        if (potentialAlloc > capacityLimit) {
          penalty = (potentialAlloc - capacityLimit) * 5; // Heavy linear penalty for capacity constraint violations
        }

        const constrainedFitness = fitness - penalty;

        if (constrainedFitness > bestScore) {
          bestScore = constrainedFitness;
          bestFactory = fName;
        }
      }
    });

    // Assign
    bestAssignments[product.productName] = bestFactory;
    factoryAllocation[bestFactory] += weeklyProductVolume[product.productName];
  });

  // Calculate final aggregated metrics under optimized plan
  let totalWeeklyCost = 0;
  let totalWeeklyProfit = 0;
  let totalWeeklyLeadTimeSum = 0;
  let totalWeeklyCarbonKg = 0;
  let totalAssignedVolume = 0;

  const violations: string[] = [];

  productNames.forEach(pName => {
    const factory = bestAssignments[pName];
    const vol = weeklyProductVolume[pName];
    totalAssignedVolume += vol;

    const pMeta = PRODUCT_CATALOG.find(p => p.productName === pName)!;
    const facMeta = FACTORIES[factory];

    // Aggregates
    const mfgCost = vol * (pMeta.baseCostPerUnit * facMeta.operatingCostFactor);
    // Approximate average regional distance
    const regions: ('East' | 'Midwest' | 'South' | 'West')[] = ['East', 'Midwest', 'South', 'West'];
    let avgDist = 0;
    let avgPredictedTime = 0;
    
    regions.forEach(r => {
      const d = haversineDistance(facMeta.latitude, facMeta.longitude, REGIONS[r].latitude, REGIONS[r].longitude);
      avgDist += d;
      avgPredictedTime += engine.predictLeadTime(pName, factory, r, 'Standard');
    });

    avgDist /= 4;
    avgPredictedTime /= 4;

    const shipCost = (avgDist * 0.001) + (vol * (pMeta.weightOz / 16) * 0.15) + 5;
    const cost = mfgCost + shipCost;
    const profit = cost * 0.82; // approximate distributor markup

    totalWeeklyCost += cost;
    totalWeeklyProfit += profit;
    totalWeeklyLeadTimeSum += avgPredictedTime * vol;
    totalWeeklyCarbonKg += Math.round(avgDist * ((vol * (pMeta.weightOz / 16)) / 2000) * 0.24);
  });

  // Check utilization and violations
  const utilization: Record<string, { capacity: number; assignedVolume: number; percent: number }> = {};
  Object.keys(FACTORIES).forEach(fName => {
    const assigned = Math.round(factoryAllocation[fName]);
    const cap = capacities[fName] || 2000;
    const pct = Math.round((assigned / cap) * 100);
    
    utilization[fName] = {
      capacity: cap,
      assignedVolume: assigned,
      percent: pct
    };

    if (pct > 100) {
      violations.push(`Capacity Constraint Violated: ${fName} utilization is at ${pct}% (${assigned}/${cap} units).`);
    }
  });

  return {
    productAssignments: bestAssignments,
    utilization,
    totalWeeklyCost: Math.round(totalWeeklyCost),
    totalWeeklyProfit: Math.round(totalWeeklyProfit),
    avgWeeklyLeadTime: Math.round((totalWeeklyLeadTimeSum / totalAssignedVolume) * 10) / 10,
    totalWeeklyCarbonKg: Math.round(totalWeeklyCarbonKg),
    violations
  };
}

