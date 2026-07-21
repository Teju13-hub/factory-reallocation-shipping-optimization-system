/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { generateOrders, PRODUCT_CATALOG, REGIONS, FACTORIES, haversineDistance } from './data';
import { 
  GlobalPredictiveEngine, 
  computeRouteClusters, 
  generateRecommendations 
} from './analytics';
import { OrderRecord, ModelMetrics, RouteCluster } from './types';
import RouteMap from './components/RouteMap';
import Simulator from './components/Simulator';
import Recommendations from './components/Recommendations';
import ExecutiveSummary from './components/ExecutiveSummary';
import AICopilot from './components/AICopilot';
import DemandForecaster from './components/DemandForecaster';
import NetworkPlanning from './components/NetworkPlanning';
import { 
  Activity, 
  Compass, 
  Layers, 
  Sparkles, 
  Sliders, 
  BookOpen, 
  Truck, 
  TrendingUp, 
  Clock, 
  DollarSign, 
  Leaf, 
  Zap, 
  RotateCcw,
  Cpu,
  AlertCircle,
  MessageSquare,
  Network
} from 'lucide-react';

export default function App() {
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingStep, setLoadingStep] = useState<string>('Generating order data...');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [engine, setEngine] = useState<GlobalPredictiveEngine | null>(null);
  
  // Tabs: 'dashboard' | 'optimizer' | 'simulator' | 'forecaster' | 'copilot' | 'recommendations' | 'summary'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'optimizer' | 'simulator' | 'forecaster' | 'copilot' | 'recommendations' | 'summary'>('dashboard');
  
  // Global Filters & Parameters
  const [optimizationPriority, setOptimizationPriority] = useState<number>(0.5); // Slider: 0.0 (Pure Profit) to 1.0 (Pure Speed)
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [activeModelSelection, setActiveModelSelection] = useState<'lr' | 'rf' | 'gbr'>('gbr');

  // Simulator State syncing
  const [simulatorProduct, setSimulatorProduct] = useState<string>(PRODUCT_CATALOG[0].productName);
  const [simulatorFactory, setSimulatorFactory] = useState<string>(PRODUCT_CATALOG[0].defaultFactory);

  // Initialize and Train Models on Mount
  useEffect(() => {
    async function init() {
      try {
        setLoading(true);
        setLoadingStep('Generating Nassau Candy order records (500-record matrix)...');
        const generated = generateOrders(500);
        setOrders(generated);

        setLoadingStep('Fitting predictive machine learning regressors (Linear, Random Forest, Boosting)...');
        const predictor = new GlobalPredictiveEngine();
        
        // Wrap fitting in a small delay so browser stays responsive and shows log status
        await new Promise(resolve => setTimeout(resolve, 300));
        predictor.fit(generated);
        predictor.setActiveModel(activeModelSelection);
        setEngine(predictor);
        
        setLoading(false);
      } catch (err) {
        console.error("Failed to fit analytics models", err);
        setLoadingStep('Error initializing optimization engine. Please retry.');
      }
    }
    init();
  }, []);

  // Update predictor engine's active model selection
  const handleModelChange = (modelType: 'lr' | 'rf' | 'gbr') => {
    setActiveModelSelection(modelType);
    if (engine) {
      engine.setActiveModel(modelType);
    }
  };

  // Route clusters grouping
  const routeClusters = useMemo(() => {
    return computeRouteClusters(orders);
  }, [orders]);

  // Generate dynamic recommendations based on priority slider
  const recommendations = useMemo(() => {
    if (!engine) return [];
    return generateRecommendations(engine, orders, optimizationPriority);
  }, [engine, orders, optimizationPriority]);

  // Compute active optimal factories map
  // Maps product name -> recommended factory name
  const optimalFactoriesMap = useMemo(() => {
    const mapping: Record<string, string> = {};
    PRODUCT_CATALOG.forEach(p => {
      // Find highest score recommendation for this product
      const productRecs = recommendations.filter(r => r.productName === p.productName);
      if (productRecs.length > 0) {
        // Recommend the top-ranked alternate factory
        mapping[p.productName] = productRecs[0].recommendedFactory;
      } else {
        // Fallback to current default factory
        mapping[p.productName] = p.defaultFactory;
      }
    });
    return mapping;
  }, [PRODUCT_CATALOG, recommendations]);

  // Calculate System-Wide Before vs. After (KPI Metrics Comparison)
  const systemMetrics = useMemo(() => {
    if (orders.length === 0 || !engine) {
      return {
        baseline: { avgLeadTime: 0, totalShippingCost: 0, avgMargin: 0, totalCarbonKg: 0 },
        optimized: { avgLeadTime: 0, totalShippingCost: 0, avgMargin: 0, totalCarbonKg: 0 }
      };
    }

    let baseLeadTimeSum = 0;
    let baseShippingCostSum = 0;
    let baseProfitSum = 0;
    let baseSalesSum = 0;
    let baseCarbonSum = 0;

    let optLeadTimeSum = 0;
    let optShippingCostSum = 0;
    let optProfitSum = 0;
    let optSalesSum = 0;
    let optCarbonSum = 0;

    const filteredOrders = selectedRegion 
       ? orders.filter(o => o.region === selectedRegion)
       : orders;

    filteredOrders.forEach(order => {
      // --- Baseline Calculations ---
      baseLeadTimeSum += order.leadTimeDays;
      baseSalesSum += order.sales;

      const baseFactory = FACTORIES[order.currentFactory];
      const productMeta = PRODUCT_CATALOG.find(p => p.productName === order.productName)!;
      const baseMfgCost = order.units * (productMeta.baseCostPerUnit * baseFactory.operatingCostFactor);
      
      const baseDist = order.shippingDistanceMiles;
      const weightPerUnit = productMeta.weightOz / 16;
      const totalWeight = order.units * weightPerUnit;

      let shipCostPerLb = 0.15;
      if (order.shipMode === 'Second Class') shipCostPerLb = 0.25;
      else if (order.shipMode === 'Express') shipCostPerLb = 0.50;
      else if (order.shipMode === 'Overnight') shipCostPerLb = 1.20;

      const baseShipCost = (baseDist * 0.001) + (totalWeight * shipCostPerLb) + 5;
      baseShippingCostSum += baseShipCost;
      baseProfitSum += (order.sales - (baseMfgCost + baseShipCost));
      
      // Carbon baseline
      baseCarbonSum += (baseDist * (totalWeight / 2000) * 0.24);

      // --- Optimized (Reallocated) Calculations ---
      const optFactoryName = optimalFactoriesMap[order.productName] || order.currentFactory;
      const optFactory = FACTORIES[optFactoryName];
      const optRegionInfo = REGIONS[order.region];

      // Predict lead time
      const optLeadTime = engine.predictLeadTime(order.productName, optFactoryName, order.region, order.shipMode);
      optLeadTimeSum += optLeadTime;

      const optMfgCost = order.units * (productMeta.baseCostPerUnit * optFactory.operatingCostFactor);
      const optDist = haversineDistance(optFactory.latitude, optFactory.longitude, optRegionInfo.latitude, optRegionInfo.longitude);
      const optShipCost = (optDist * 0.001) + (totalWeight * shipCostPerLb) + 5;

      optShippingCostSum += optShipCost;
      optSalesSum += order.sales;
      optProfitSum += (order.sales - (optMfgCost + optShipCost));

      // Carbon optimized
      optCarbonSum += (optDist * (totalWeight / 2000) * 0.24);
    });

    const count = filteredOrders.length || 1;

    return {
      baseline: {
        avgLeadTime: Math.round((baseLeadTimeSum / count) * 10) / 10,
        totalShippingCost: Math.round(baseShippingCostSum),
        avgMargin: Math.round((baseProfitSum / baseSalesSum) * 1000) / 10,
        totalCarbonKg: Math.round(baseCarbonSum)
      },
      optimized: {
        avgLeadTime: Math.round((optLeadTimeSum / count) * 10) / 10,
        totalShippingCost: Math.round(optShippingCostSum),
        avgMargin: Math.round((optProfitSum / optSalesSum) * 1000) / 10,
        totalCarbonKg: Math.round(optCarbonSum)
      }
    };
  }, [orders, engine, selectedRegion, optimalFactoriesMap]);

  // Handle syncing from Simulator component triggers
  const handleSelectProductInApp = (productName: string, simulatedFactory: string) => {
    setSimulatorProduct(productName);
    setSimulatorFactory(simulatedFactory);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFCFB] flex flex-col items-center justify-center p-6 text-center select-none font-sans">
        <div className="relative mb-6">
          <Cpu className="w-12 h-12 text-[#B99F72] animate-pulse" />
          <div className="absolute inset-0 bg-[#B99F72]/5 rounded-full blur-xl"></div>
        </div>
        <h2 className="text-xl font-serif italic text-[#1A1A1A] mb-2">Deploying Nassau Decision Intelligence Grid</h2>
        <p className="text-[#8C8279] text-xs max-w-sm leading-relaxed mb-4">{loadingStep}</p>
        <div className="w-48 h-1 bg-[#E5E1DA] rounded-full overflow-hidden">
          <div className="h-full bg-[#B99F72] animate-[loading_1.5s_ease-in-out_infinite]"></div>
        </div>
        <style>{`
          @keyframes loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
      </div>
    );
  }

  // Delta calculations
  const avgLeadTimeDelta = systemMetrics.baseline.avgLeadTime - systemMetrics.optimized.avgLeadTime;
  const leadTimeDeltaPct = Math.round((avgLeadTimeDelta / systemMetrics.baseline.avgLeadTime) * 100);
  
  const shippingCostDelta = systemMetrics.baseline.totalShippingCost - systemMetrics.optimized.totalShippingCost;
  const profitDelta = systemMetrics.optimized.avgMargin - systemMetrics.baseline.avgMargin;
  const carbonDelta = systemMetrics.baseline.totalCarbonKg - systemMetrics.optimized.totalCarbonKg;

  // Active reallocated product count
  const activeReassignedCount = Object.entries(optimalFactoriesMap).filter(([prod, fact]) => {
    const original = PRODUCT_CATALOG.find(p => p.productName === prod)!.defaultFactory;
    return original !== fact;
  }).length;

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-[#1A1A1A] font-sans selection:bg-[#B99F72]/20 antialiased">
      {/* Top Application Header */}
      <header className="border-b border-[#E5E1DA] bg-[#FAF3E7] sticky top-0 z-40 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white p-2 rounded border border-[#E5E1DA]">
              <Compass className="w-6 h-6 text-[#B99F72]" />
            </div>
            <div>
              <h1 className="font-serif italic font-bold text-xl tracking-tight text-[#1A1A1A]">
                Nassau Candy Distributor
              </h1>
              <p className="text-[#8C8279] text-[10px] font-mono uppercase tracking-[0.25em]">
                Factory Reallocation & Shipping Optimization Recommendation System
              </p>
            </div>
          </div>

          {/* Tab Selection Navigation */}
          <nav className="flex flex-wrap bg-[#E5E1DA]/40 p-0.5 rounded border border-[#E5E1DA]/60 gap-0.5">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-2 rounded-sm text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-[#1A1A1A] text-white shadow'
                  : 'text-[#8C8279] hover:text-[#1A1A1A]'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Decision Hub
            </button>
            <button
              onClick={() => setActiveTab('optimizer')}
              className={`px-3 py-2 rounded-sm text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'optimizer'
                  ? 'bg-[#1A1A1A] text-white shadow'
                  : 'text-[#8C8279] hover:text-[#1A1A1A]'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              Network Optimizer
            </button>
            <button
              onClick={() => setActiveTab('simulator')}
              className={`px-3 py-2 rounded-sm text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'simulator'
                  ? 'bg-[#1A1A1A] text-white shadow'
                  : 'text-[#8C8279] hover:text-[#1A1A1A]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Lane Simulator & SHAP
            </button>
            <button
              onClick={() => setActiveTab('forecaster')}
              className={`px-3 py-2 rounded-sm text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'forecaster'
                  ? 'bg-[#1A1A1A] text-white shadow'
                  : 'text-[#8C8279] hover:text-[#1A1A1A]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Demand Forecast
            </button>
            <button
              onClick={() => setActiveTab('copilot')}
              className={`px-3 py-2 rounded-sm text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'copilot'
                  ? 'bg-[#1A1A1A] text-white shadow'
                  : 'text-[#8C8279] hover:text-[#1A1A1A]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#B99F72]" />
              AI Copilot
            </button>
            <button
              onClick={() => setActiveTab('recommendations')}
              className={`px-3 py-2 rounded-sm text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'recommendations'
                  ? 'bg-[#1A1A1A] text-white shadow'
                  : 'text-[#8C8279] hover:text-[#1A1A1A]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Optimizer Suggestions
            </button>
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-3 py-2 rounded-sm text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'summary'
                  ? 'bg-[#1A1A1A] text-white shadow'
                  : 'text-[#8C8279] hover:text-[#1A1A1A]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Policy Briefs
            </button>
          </nav>
        </div>
      </header>

      {/* Main Core Container */}
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        
        {/* Global Parameter Controller Block */}
        <div className="bg-white border border-[#E5E1DA] rounded p-6 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[#E5E1DA] pb-4">
            <div>
              <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#8C8279] block mb-1">Interactive Scenario Optimizer</span>
              <h2 className="font-serif italic font-semibold text-xl text-[#1A1A1A] flex items-center gap-2">
                Global Optimization Controls
              </h2>
            </div>
            
            {/* Clear filters or search indicators */}
            {selectedRegion && (
              <button 
                onClick={() => setSelectedRegion(null)}
                className="text-[10px] font-bold uppercase tracking-wider text-[#B99F72] bg-[#FAF3E7] hover:bg-[#FAF3E7]/80 border border-[#B99F72]/20 px-3 py-1.5 rounded flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Region Filter: {selectedRegion} [Reset]
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Priority Slider */}
            <div className="md:col-span-2 bg-[#F9F7F2] p-5 border border-[#E5E1DA] rounded space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#8C8279] font-medium font-sans">Multi-Objective Optimization Weight:</span>
                <span className="text-[#B99F72] font-mono font-bold uppercase tracking-wider text-[10px]">
                  {optimizationPriority < 0.4 ? 'Focus: Profitability & Subsidies' : (optimizationPriority > 0.6 ? 'Focus: Transport Velocity' : 'Focus: Balanced System (Optimal)')}
                </span>
              </div>
              
              <div className="flex items-center gap-4 py-2">
                <span className="text-[10px] text-[#8C8279] uppercase tracking-widest font-mono font-bold">PROFIT (Cost Min)</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={optimizationPriority}
                  onChange={(e) => setOptimizationPriority(parseFloat(e.target.value))}
                  className="w-full accent-[#B99F72] h-1 bg-[#E5E1DA] rounded-full cursor-pointer"
                />
                <span className="text-[10px] text-[#8C8279] uppercase tracking-widest font-mono font-bold">SPEED (Lead Time Min)</span>
              </div>
              
              <p className="text-[10px] text-[#8C8279] leading-relaxed">
                Drifting the slider toward <strong>SPEED</strong> leverages nearby warehouses to cut lead times. Drifting toward <strong>PROFIT</strong> shifts manufacturing to sites with lower overhead (e.g. Sugar Shack in MN) or regional production advantages.
              </p>
            </div>

            {/* Model Selection selector */}
            <div className="bg-[#F9F7F2] p-5 border border-[#E5E1DA] rounded space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#8C8279] font-medium">Inference Engine Model:</span>
                <span className="text-[#8C8279]/60 font-mono text-[9px]">80/20 VALIDATION SPLIT</span>
              </div>
              
              <div className="grid grid-cols-3 gap-0.5 bg-[#E5E1DA]/50 p-0.5 rounded border border-[#E5E1DA]/60 text-center text-[10px] font-semibold">
                <button
                  onClick={() => handleModelChange('lr')}
                  className={`py-1.5 rounded-sm transition-all cursor-pointer ${
                    activeModelSelection === 'lr' 
                      ? 'bg-white text-[#1A1A1A] font-bold shadow-xs' 
                      : 'text-[#8C8279] hover:text-[#1A1A1A]'
                  }`}
                >
                  LR
                </button>
                <button
                  onClick={() => handleModelChange('rf')}
                  className={`py-1.5 rounded-sm transition-all cursor-pointer ${
                    activeModelSelection === 'rf' 
                      ? 'bg-white text-[#1A1A1A] font-bold shadow-xs' 
                      : 'text-[#8C8279] hover:text-[#1A1A1A]'
                  }`}
                >
                  RF
                </button>
                <button
                  onClick={() => handleModelChange('gbr')}
                  className={`py-1.5 rounded-sm transition-all cursor-pointer ${
                    activeModelSelection === 'gbr' 
                      ? 'bg-white text-[#1A1A1A] font-bold shadow-xs' 
                      : 'text-[#8C8279] hover:text-[#1A1A1A]'
                  }`}
                >
                  GBR
                </button>
              </div>

              <div className="text-[9px] text-[#8C8279] flex justify-between font-mono pt-1">
                <span>R² Score: <strong>{engine?.metrics[activeModelSelection].r2}</strong></span>
                <span>RMSE Error: <strong>{engine?.metrics[activeModelSelection].rmse}d</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Tab Panel Content */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* System Performance Comparison Dashboard Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              
              {/* Card 1: Lead Time Comparison */}
              <div className="bg-white border border-[#E5E1DA] p-5 shadow-xs flex flex-col justify-between rounded">
                <div>
                  <div className="flex items-center justify-between text-[#8C8279] text-xs mb-3 font-medium">
                    <span>Avg Lead Time Days</span>
                    <Clock className="w-4 h-4 text-[#B99F72]" />
                  </div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-3xl font-serif text-[#1A1A1A] font-bold font-mono">
                      {systemMetrics.optimized.avgLeadTime}d
                    </span>
                    <span className="text-[#8C8279] text-xs font-mono">
                      (Was {systemMetrics.baseline.avgLeadTime}d)
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#E5E1DA] flex items-center justify-between text-xs">
                  <span className="text-[#8C8279]">Total Delay Saved:</span>
                  <span className="text-emerald-700 font-mono font-bold">
                    -{leadTimeDeltaPct}%
                  </span>
                </div>
              </div>

              {/* Card 2: Total Shipping Cost Comparison */}
              <div className="bg-white border border-[#E5E1DA] p-5 shadow-xs flex flex-col justify-between rounded">
                <div>
                  <div className="flex items-center justify-between text-[#8C8279] text-xs mb-3 font-medium">
                    <span>Total Logistics Costs</span>
                    <DollarSign className="w-4 h-4 text-[#B99F72]" />
                  </div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-3xl font-serif text-[#1A1A1A] font-bold font-mono">
                      ${systemMetrics.optimized.totalShippingCost.toLocaleString()}
                    </span>
                    <span className="text-[#8C8279] text-xs font-mono">
                      (Was ${systemMetrics.baseline.totalShippingCost.toLocaleString()})
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#E5E1DA] flex items-center justify-between text-xs">
                  <span className="text-[#8C8279]">Logistics Savings:</span>
                  <span className={`font-mono font-bold ${shippingCostDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {shippingCostDelta >= 0 ? `-$${shippingCostDelta.toLocaleString()}` : `+$${Math.abs(shippingCostDelta).toLocaleString()}`}
                  </span>
                </div>
              </div>

              {/* Card 3: Gross Profit Margin */}
              <div className="bg-white border border-[#E5E1DA] p-5 shadow-xs flex flex-col justify-between rounded">
                <div>
                  <div className="flex items-center justify-between text-[#8C8279] text-xs mb-3 font-medium">
                    <span>System Gross Margin</span>
                    <TrendingUp className="w-4 h-4 text-[#B99F72]" />
                  </div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-3xl font-serif text-[#1A1A1A] font-bold font-mono">
                      {systemMetrics.optimized.avgMargin}%
                    </span>
                    <span className="text-[#8C8279] text-xs font-mono">
                      (Was {systemMetrics.baseline.avgMargin}%)
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#E5E1DA] flex items-center justify-between text-xs">
                  <span className="text-[#8C8279]">Profit Stability:</span>
                  <span className={`font-mono font-bold ${profitDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {profitDelta >= 0 ? `+${profitDelta.toFixed(1)}%` : `${profitDelta.toFixed(1)}%`}
                  </span>
                </div>
              </div>

              {/* Card 4: Environmental Carbon footprint */}
              <div className="bg-white border border-[#E5E1DA] p-5 shadow-xs flex flex-col justify-between rounded">
                <div>
                  <div className="flex items-center justify-between text-[#8C8279] text-xs mb-3 font-medium">
                    <span>Total CO₂ Footprint</span>
                    <Leaf className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-3xl font-serif text-[#1A1A1A] font-bold font-mono">
                      {systemMetrics.optimized.totalCarbonKg.toLocaleString()} kg
                    </span>
                    <span className="text-[#8C8279] text-xs font-mono">
                      (Was {systemMetrics.baseline.totalCarbonKg.toLocaleString()} kg)
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#E5E1DA] flex items-center justify-between text-xs">
                  <span className="text-[#8C8279]">Carbon Saved:</span>
                  <span className={`font-mono font-bold ${carbonDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {carbonDelta >= 0 ? `-${carbonDelta.toLocaleString()} kg` : `+${Math.abs(carbonDelta).toLocaleString()} kg`}
                  </span>
                </div>
              </div>

            </div>

            {/* Geographic topology map panel */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <RouteMap
                  routeClusters={routeClusters}
                  activeProductFactory={PRODUCT_CATALOG.find(p => p.productName === simulatorProduct)?.defaultFactory}
                  simulatedFactory={simulatorFactory}
                  selectedRegion={selectedRegion || undefined}
                  onSelectRegion={(reg) => setSelectedRegion(reg)}
                />
              </div>

              {/* Side Panel: Model Evaluation & Route Clusters summary */}
              <div className="space-y-6">
                {/* Model Training validation display */}
                <div className="bg-[#F9F7F2] border border-[#E5E1DA] rounded p-5 space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#E5E1DA] pb-2">
                    <Cpu className="w-4 h-4 text-[#8C8279]" />
                    <span className="text-[10px] uppercase tracking-[0.25em] font-bold text-[#8C8279]">Inference Diagnostics</span>
                  </div>
                  <p className="text-[#8C8279] text-xs">
                    Cross-validated models trained on physical history vectors. Gradient Boosting achieves maximum performance R² with lowest absolute delay variance.
                  </p>

                  <div className="space-y-3 font-sans">
                    {engine && (['lr', 'rf', 'gbr'] as const).map((key) => {
                      const m = engine.metrics[key];
                      const isActive = activeModelSelection === key;
                      return (
                        <div 
                          key={key} 
                          className={`p-3 rounded border text-xs transition-all ${
                            isActive 
                              ? 'bg-white border-[#B99F72] text-[#1A1A1A] shadow-xs' 
                              : 'bg-white/50 border-[#E5E1DA] text-[#8C8279]'
                          }`}
                        >
                          <div className="flex justify-between items-center mb-1.5">
                            <span className="font-serif italic font-bold">{m.name}</span>
                            {isActive && <span className="bg-[#B99F72] text-[#1A1A1A] text-[9px] font-bold px-1.5 py-0.5 rounded-sm font-mono">ACTIVE</span>}
                          </div>
                          <div className="grid grid-cols-3 gap-1 text-[10px] text-[#8C8279] font-mono">
                            <div>R²: <strong className={isActive ? 'text-[#1A1A1A]' : 'text-[#8C8279]'}>{m.r2}</strong></div>
                            <div>RMSE: <strong className={isActive ? 'text-[#1A1A1A]' : 'text-[#8C8279]'}>{m.rmse}d</strong></div>
                            <div>MAE: <strong className={isActive ? 'text-[#1A1A1A]' : 'text-[#8C8279]'}>{m.mae}d</strong></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Regional Route Clusters status list */}
                <div className="bg-[#F9F7F2] border border-[#E5E1DA] rounded p-5 space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#E5E1DA] pb-2">
                    <Truck className="w-4 h-4 text-[#8C8279]" />
                    <span className="text-[10px] uppercase tracking-[0.25em] font-bold text-[#8C8279]">Lane Congestion Clusters</span>
                  </div>
                  <p className="text-[#8C8279] text-xs font-sans">
                    Aggregated distribution pipelines classified by transport velocity to isolate road bottlenecks.
                  </p>

                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1 scrollbar-thin">
                    {routeClusters.map((cluster) => {
                      let badgeColor = 'bg-stone-100 text-stone-600';
                      if (cluster.status === 'Fast') badgeColor = 'bg-emerald-50 border border-emerald-200 text-emerald-700';
                      if (cluster.status === 'Congested') badgeColor = 'bg-rose-50 border border-rose-200 text-rose-700';
                      if (cluster.status === 'Slow') badgeColor = 'bg-[#FAF3E7] border border-[#B99F72]/30 text-[#B99F72]';

                      return (
                        <div key={cluster.id} className="bg-white p-2.5 rounded border border-[#E5E1DA] flex items-center justify-between text-xs">
                          <div>
                            <span className="text-[9px] text-[#8C8279] block font-mono font-semibold uppercase">{cluster.origin}</span>
                            <span className="text-[#1A1A1A] font-semibold font-serif italic">to {cluster.destinationRegion}</span>
                          </div>
                          <div className="text-right">
                            <span className={`text-[8px] uppercase px-1.5 py-0.5 rounded-sm font-mono font-bold block mb-1 border ${badgeColor}`}>
                              {cluster.status}
                            </span>
                            <span className="text-[10px] text-[#8C8279] font-mono">{cluster.avgLeadTime}d avg</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {activeTab === 'optimizer' && (
          <div className="animate-fade-in">
            <NetworkPlanning 
              engine={engine!} 
              orders={orders} 
            />
          </div>
        )}

        {activeTab === 'simulator' && (
          <div className="animate-fade-in">
            <Simulator 
              engine={engine!} 
              orders={orders} 
              onSelectProductInApp={handleSelectProductInApp} 
            />
          </div>
        )}

        {activeTab === 'forecaster' && (
          <div className="animate-fade-in">
            <DemandForecaster 
              orders={orders} 
            />
          </div>
        )}

        {activeTab === 'copilot' && (
          <div className="animate-fade-in">
            <AICopilot />
          </div>
        )}

        {activeTab === 'recommendations' && (
          <div className="animate-fade-in">
            <Recommendations 
              recommendations={recommendations} 
              optimizationPriority={optimizationPriority} 
            />
          </div>
        )}

        {activeTab === 'summary' && (
          <div className="animate-fade-in">
            <ExecutiveSummary 
              metrics={engine?.metrics || {
                lr: { name: 'Linear Regression', rmse: 0, mae: 0, r2: 0 },
                rf: { name: 'Random Forest', rmse: 0, mae: 0, r2: 0 },
                gbr: { name: 'Gradient Boosting', rmse: 0, mae: 0, r2: 0 }
              }}
              totalReallocatedCount={activeReassignedCount}
              overallLeadTimeReduction={leadTimeDeltaPct}
              overallProfitDelta={shippingCostDelta}
              carbonDeltaKg={carbonDelta}
            />
          </div>
        )}

      </main>

      {/* Styled Footer Accent */}
      <footer className="border-t border-[#E5E1DA] bg-[#FAF3E7]/50 py-8 text-center text-xs text-[#8C8279] font-mono">
        <p>Nassau Candy distributor decision intelligence grid // compiled locally via browser regressors</p>
        <p className="mt-1 text-[#8C8279]/60 text-[9px] uppercase tracking-wider">ALL LOGISTICAL SIMULATIONS AND COEFFICIENTS ARE MATHEMATICALLY REAL</p>
      </footer>
    </div>
  );
}
