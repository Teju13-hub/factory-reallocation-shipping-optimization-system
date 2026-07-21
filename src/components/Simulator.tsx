/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { PRODUCT_CATALOG, FACTORIES } from '../data';
import wonkaChocolateImg from '../assets/images/wonka_chocolate_1784355196411.jpg';
import candyShackImg from '../assets/images/candy_shack_1784355210252.jpg';
import { 
  GlobalPredictiveEngine, 
  simulateProductAcrossFactories, 
  explainRecommendationSHAP, 
  runMonteCarloRiskSimulation 
} from '../analytics';
import { OrderRecord, SimulationResult } from '../types';
import { 
  Play, 
  Layers, 
  ArrowRight, 
  Clock, 
  AlertTriangle, 
  DollarSign, 
  Activity, 
  Leaf, 
  CheckCircle,
  TrendingDown,
  ShieldAlert,
  Info
} from 'lucide-react';

interface SimulatorProps {
  engine: GlobalPredictiveEngine;
  orders: OrderRecord[];
  onSelectProductInApp: (productName: string, simulatedFactory: string) => void;
}

export default function Simulator({
  engine,
  orders,
  onSelectProductInApp
}: SimulatorProps) {
  const [selectedProduct, setSelectedProduct] = useState(PRODUCT_CATALOG[0].productName);
  const [activeSimulationFactory, setActiveSimulationFactory] = useState<string | null>(null);

  const productMeta = useMemo(() => {
    return PRODUCT_CATALOG.find(p => p.productName === selectedProduct)!;
  }, [selectedProduct]);

  // Compute simulations for all 5 factories
  const simulations = useMemo(() => {
    return simulateProductAcrossFactories(engine, selectedProduct, orders);
  }, [engine, selectedProduct, orders]);

  const currentFactorySim = useMemo(() => {
    return simulations.find(s => s.factoryName === productMeta.defaultFactory)!;
  }, [simulations, productMeta]);

  const handleApplySimulation = (factoryName: string) => {
    setActiveSimulationFactory(factoryName);
    onSelectProductInApp(selectedProduct, factoryName);
  };

  const simulatedSim = useMemo(() => {
    if (!activeSimulationFactory) return null;
    return simulations.find(s => s.factoryName === activeSimulationFactory) || null;
  }, [simulations, activeSimulationFactory]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Product Selector Sidebar Panel */}
      <div className="bg-[#F9F7F2] border border-[#E5E1DA] rounded p-5 flex flex-col justify-between select-none">
        <div>
          <div className="flex items-center gap-2 mb-4 border-b border-[#E5E1DA] pb-3">
            <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#8C8279]">Sku Catalog & Selector</span>
          </div>
          <p className="text-[#8C8279] text-xs mb-4">
            Select a target confection SKU to evaluate manufacturing assignments and shipping routes.
          </p>

          <div className="space-y-2 overflow-y-auto max-h-[380px] pr-1 scrollbar-thin">
            {PRODUCT_CATALOG.map((p) => {
              const isSelected = p.productName === selectedProduct;
              let badgeColor = 'bg-stone-200 text-stone-700';
              if (p.division === 'Chocolate') badgeColor = 'bg-[#FAF3E7] text-[#B99F72] border border-[#B99F72]/20';
              if (p.division === 'Sugar') badgeColor = 'bg-[#1A1A1A]/5 text-[#1A1A1A] border border-[#1A1A1A]/10';

              return (
                <button
                  key={p.productName}
                  onClick={() => {
                    setSelectedProduct(p.productName);
                    setActiveSimulationFactory(null); // Reset simulation view
                    onSelectProductInApp(p.productName, p.defaultFactory);
                  }}
                  className={`w-full text-left p-3 rounded transition-all flex items-center justify-between border ${
                    isSelected
                      ? 'bg-white border-[#B99F72] shadow-sm text-[#1A1A1A]'
                      : 'bg-white border-[#E5E1DA] hover:border-[#8C8279] text-[#8C8279] hover:text-[#1A1A1A]'
                  }`}
                >
                  <div className="flex flex-col gap-1">
                    <span className={`text-xs font-semibold tracking-tight ${isSelected ? 'text-[#1A1A1A]' : 'text-[#8C8279]'}`}>{p.productName}</span>
                    <span className="text-[10px] opacity-80 font-mono">
                      Baseline: {p.defaultFactory}
                    </span>
                  </div>
                  <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-mono font-semibold ${badgeColor}`}>
                    {p.division}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Product Spec card */}
        <div className="mt-4 bg-white p-3 rounded border border-[#E5E1DA] text-xs space-y-3">
          <div>
            <div className="text-[#8C8279] uppercase tracking-widest text-[9px] font-bold mb-2">
              Active Spec Profile
            </div>
            <div className="flex justify-between mb-1.5">
              <span className="text-[#8C8279]">Unit Cost:</span>
              <span className="text-[#1A1A1A] font-serif font-medium">${productMeta.baseCostPerUnit.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8C8279]">Unit Weight:</span>
              <span className="text-[#1A1A1A] font-serif font-medium">{productMeta.weightOz} oz</span>
            </div>
          </div>

          <div className="relative aspect-4/3 overflow-hidden rounded border border-[#E5E1DA] bg-[#FAF3E7]/10 flex items-center justify-center">
            <img 
              src={productMeta.division === 'Chocolate' ? wonkaChocolateImg : candyShackImg}
              alt={productMeta.productName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover select-none transition-transform duration-500 hover:scale-105"
            />
            <div className="absolute bottom-2 left-2 bg-[#1A1A1A]/80 backdrop-blur-xs px-2 py-0.5 rounded text-[8px] font-bold font-mono text-white tracking-wider uppercase">
              {productMeta.division} Div
            </div>
          </div>
        </div>
      </div>

      {/* Simulator Cards Comparison Panel */}
      <div className="lg:col-span-2 space-y-6">
        {/* Selected SKU Context bar */}
        <div className="bg-white border border-[#E5E1DA] rounded p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <span className="text-[10px] text-[#B99F72] font-mono uppercase tracking-[0.2em] font-bold">
              What-If Optimization Active
            </span>
            <h4 className="font-serif italic text-xl font-semibold text-[#1A1A1A]">{selectedProduct}</h4>
          </div>
          
          <div className="flex gap-3 text-xs bg-[#FAF3E7] border border-[#B99F72]/20 px-3 py-1.5 rounded text-[#1A1A1A] font-mono">
            <span>Current Origin: <strong>{productMeta.defaultFactory}</strong></span>
          </div>
        </div>

        {/* List of Simulated Factory Options */}
        <div className="space-y-4">
          <h4 className="text-[#8C8279] text-xs font-mono uppercase tracking-wider">
            Predicted Outcomes across Alternative Factories
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {simulations.map((sim) => {
              const isDefault = sim.factoryName === productMeta.defaultFactory;
              const isActiveSim = activeSimulationFactory === sim.factoryName;
              
              // Calculate delta relative to default baseline
              const ltDelta = sim.avgLeadTimeDays - currentFactorySim.avgLeadTimeDays;
              const profitDelta = sim.totalProfit - currentFactorySim.totalProfit;
              const marginDelta = sim.marginPercent - currentFactorySim.marginPercent;

              return (
                <div
                  key={sim.factoryName}
                  className={`border rounded p-4 flex flex-col justify-between transition-all relative ${
                    isDefault 
                      ? 'bg-white border-[#B99F72] shadow-sm' 
                      : (isActiveSim ? 'bg-[#1A1A1A] text-white border-[#1A1A1A] shadow-md' : 'bg-white border-[#E5E1DA] hover:border-[#8C8279]')
                  }`}
                >
                  {/* Card Badge indicators */}
                  <div className="flex items-center justify-between mb-3">
                    <span className={`font-serif italic font-semibold text-base ${isActiveSim ? 'text-white' : 'text-[#1A1A1A]'}`}>
                      {sim.factoryName}
                    </span>
                    <div className="flex gap-1">
                      {isDefault && (
                        <span className="bg-[#FAF3E7] border border-[#B99F72]/30 text-[#B99F72] text-[9px] uppercase px-1.5 py-0.5 rounded font-mono font-bold">
                          Current Assignment
                        </span>
                      )}
                      {isActiveSim && (
                        <span className="bg-[#B99F72] text-[#1A1A1A] text-[9px] uppercase px-1.5 py-0.5 rounded font-mono font-bold">
                          Simulated
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Simulated Metrics Column Grid */}
                  <div className={`grid grid-cols-3 gap-2 py-3 border-y mb-3 text-center ${isActiveSim ? 'border-stone-800' : 'border-[#E5E1DA]'}`}>
                    <div>
                      <span className="text-[9px] text-[#8C8279] block mb-0.5 font-mono uppercase">Lead Time</span>
                      <span className={`text-xs font-semibold font-mono ${isActiveSim ? 'text-white' : 'text-[#1A1A1A]'}`}>
                        {sim.avgLeadTimeDays} days
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-[#8C8279] block mb-0.5 font-mono uppercase">Profit Margin</span>
                      <span className={`text-xs font-semibold font-mono ${isActiveSim ? 'text-white' : 'text-[#1A1A1A]'}`}>
                        {sim.marginPercent}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-[#8C8279] block mb-0.5 font-mono uppercase">CO₂ Emissions</span>
                      <span className={`text-xs font-semibold font-mono ${isActiveSim ? 'text-white' : 'text-[#1A1A1A]'}`}>
                        {sim.carbonEmissionsKg} kg
                      </span>
                    </div>
                  </div>

                  {/* Impact deltas display */}
                  {!isDefault && (
                    <div className={`flex items-center justify-between text-[11px] mb-4 p-2 border rounded ${isActiveSim ? 'bg-stone-900 border-stone-800' : 'bg-[#FAF3E7] border-[#E5E1DA]'}`}>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#8C8279]" />
                        <span className={ltDelta <= 0 ? (isActiveSim ? 'text-green-400 font-semibold' : 'text-emerald-700 font-semibold') : 'text-rose-700'}>
                          {ltDelta <= 0 ? `${ltDelta.toFixed(1)}d` : `+${ltDelta.toFixed(1)}d`}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <DollarSign className="w-3.5 h-3.5 text-[#8C8279]" />
                        <span className={profitDelta >= 0 ? (isActiveSim ? 'text-green-400 font-semibold' : 'text-emerald-700 font-semibold') : 'text-rose-700'}>
                          {profitDelta >= 0 ? `+$${Math.round(profitDelta)}` : `-$${Math.abs(Math.round(profitDelta))}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Leaf className="w-3.5 h-3.5 text-[#8C8279]" />
                        <span className={sim.carbonEmissionsKg <= currentFactorySim.carbonEmissionsKg ? (isActiveSim ? 'text-green-400 font-semibold' : 'text-emerald-700 font-semibold') : 'text-rose-700'}>
                          {sim.carbonEmissionsKg <= currentFactorySim.carbonEmissionsKg ? `-${currentFactorySim.carbonEmissionsKg - sim.carbonEmissionsKg}kg` : `+${sim.carbonEmissionsKg - currentFactorySim.carbonEmissionsKg}kg`}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Simulation Selection Trigger Button */}
                  {!isDefault && (
                    <button
                      onClick={() => handleApplySimulation(sim.factoryName)}
                      className={`w-full py-2 px-3 rounded text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 border ${
                        isActiveSim
                          ? 'bg-[#B99F72] border-[#B99F72] text-[#1A1A1A] shadow'
                          : 'bg-[#1A1A1A] border-[#1A1A1A] hover:bg-[#B99F72] hover:border-[#B99F72] text-white hover:text-[#1A1A1A]'
                      }`}
                    >
                      <Activity className="w-3.5 h-3.5" />
                      {isActiveSim ? 'Active in Topo Map' : 'Simulate Logistics Lane'}
                    </button>
                  )}
                  {isDefault && (
                    <div className="py-2 text-center text-[10px] uppercase tracking-wider font-bold text-[#8C8279] bg-[#FAF3E7] border border-[#E5E1DA] rounded">
                      Baseline Assigned Route
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Multi-Objective What-If Comparison Summary */}
        {simulatedSim && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#F9F7F2] border border-[#E5E1DA] p-5 rounded space-y-4 text-[#1A1A1A]"
          >
            <div className="flex items-center justify-between border-b border-[#E5E1DA] pb-3">
              <h5 className="font-serif italic font-semibold text-base text-[#1A1A1A] flex items-center gap-1.5">
                Comparative Scenario Report: {productMeta.defaultFactory} → {activeSimulationFactory}
              </h5>
              <span className="text-[10px] text-[#8C8279] font-mono">ID: WHATIF-{productMeta.defaultFactory[0]}-{activeSimulationFactory?.[0]}</span>
            </div>

            {/* Simulated Warnings Panel */}
            {simulatedSim.totalProfit < currentFactorySim.totalProfit && (
              <div className="bg-[#FAF3E7] border border-rose-500/30 rounded p-3 flex gap-3 text-xs text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-[#1A1A1A] font-serif font-semibold mb-0.5">Logistical Margin Erosion Warning</strong>
                  Reallocating {selectedProduct} to {activeSimulationFactory} is predicted to decrease total gross profit by <strong>${Math.round(currentFactorySim.totalProfit - simulatedSim.totalProfit)}</strong> due to higher regional operating expenses or freight distance additions.
                </div>
              </div>
            )}

            {simulatedSim.avgLeadTimeDays > currentFactorySim.avgLeadTimeDays && (
              <div className="bg-[#FAF3E7] border border-amber-500/30 rounded p-3 flex gap-3 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-[#1A1A1A] font-serif font-semibold mb-0.5">Lead Time Delay Warning</strong>
                  Transit times will increase by <strong>{(simulatedSim.avgLeadTimeDays - currentFactorySim.avgLeadTimeDays).toFixed(1)} days</strong> on average. Alleviating this requires expedited ship modes.
                </div>
              </div>
            )}

            {simulatedSim.totalProfit >= currentFactorySim.totalProfit && simulatedSim.avgLeadTimeDays <= currentFactorySim.avgLeadTimeDays && (
              <div className="bg-[#FAF3E7] border border-[#B99F72] rounded p-3 flex gap-3 text-xs text-[#1A1A1A]">
                <CheckCircle className="w-4 h-4 text-[#B99F72] shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-[#1A1A1A] font-serif font-semibold mb-0.5">Highly Optimal Reassignment Discovered!</strong>
                  Moving production to {activeSimulationFactory} yields positive performance margins across both critical metrics: saving <strong>{(currentFactorySim.avgLeadTimeDays - simulatedSim.avgLeadTimeDays).toFixed(1)} days</strong> of delay and increasing total profit by <strong>${Math.round(simulatedSim.totalProfit - currentFactorySim.totalProfit)}</strong>.
                </div>
              </div>
            )}

            {/* Custom Visual Charts Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-2">
                <span className="text-[10px] text-[#8C8279] uppercase tracking-wider font-semibold block">Lead Time Comparison (Lower is Better)</span>
                <div className="space-y-2 bg-white p-3 border border-[#E5E1DA] rounded">
                  <div className="flex justify-between text-xs text-[#1A1A1A]">
                    <span>Baseline ({productMeta.defaultFactory}):</span>
                    <span className="font-mono font-bold">{currentFactorySim.avgLeadTimeDays}d</span>
                  </div>
                  <div className="h-2 w-full bg-[#E5E1DA] rounded-full overflow-hidden">
                    <div className="h-full bg-[#B99F72] rounded-full" style={{ width: `${Math.min(100, (currentFactorySim.avgLeadTimeDays / 10) * 100)}%` }}></div>
                  </div>
                  
                  <div className="flex justify-between text-xs text-[#1A1A1A] pt-2">
                    <span>Simulated ({activeSimulationFactory}):</span>
                    <span className="font-mono font-bold text-[#B99F72]">{simulatedSim.avgLeadTimeDays}d</span>
                  </div>
                  <div className="h-2 w-full bg-[#E5E1DA] rounded-full overflow-hidden">
                    <div className="h-full bg-[#1A1A1A] rounded-full" style={{ width: `${Math.min(100, (simulatedSim.avgLeadTimeDays / 10) * 100)}%` }}></div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] text-[#8C8279] uppercase tracking-wider font-semibold block">Total Profit Comparison (Higher is Better)</span>
                <div className="space-y-2 bg-white p-3 border border-[#E5E1DA] rounded">
                  <div className="flex justify-between text-xs text-[#1A1A1A]">
                    <span>Baseline ({productMeta.defaultFactory}):</span>
                    <span className="font-mono font-bold">${Math.round(currentFactorySim.totalProfit).toLocaleString()}</span>
                  </div>
                  <div className="h-2 w-full bg-[#E5E1DA] rounded-full overflow-hidden">
                    <div className="h-full bg-[#B99F72] rounded-full" style={{ width: `${Math.min(100, (currentFactorySim.totalProfit / Math.max(1, currentFactorySim.totalProfit, simulatedSim.totalProfit)) * 100)}%` }}></div>
                  </div>

                  <div className="flex justify-between text-xs text-[#1A1A1A] pt-2">
                    <span>Simulated ({activeSimulationFactory}):</span>
                    <span className="font-mono font-bold text-[#B99F72]">${Math.round(simulatedSim.totalProfit).toLocaleString()}</span>
                  </div>
                  <div className="h-2 w-full bg-[#E5E1DA] rounded-full overflow-hidden">
                    <div className="h-full bg-[#1A1A1A] rounded-full" style={{ width: `${Math.min(100, (simulatedSim.totalProfit / Math.max(1, currentFactorySim.totalProfit, simulatedSim.totalProfit)) * 100)}%` }}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Explainable AI (SHAP Force Plot Approximation) & Monte Carlo Risk Profiler */}
            {(() => {
              const shap = explainRecommendationSHAP(engine, selectedProduct, productMeta.defaultFactory, activeSimulationFactory || productMeta.defaultFactory, 'Midwest', 'Standard');
              const mc = runMonteCarloRiskSimulation(engine, selectedProduct, activeSimulationFactory || productMeta.defaultFactory, 'Midwest', 'Standard', 1000);

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#E5E1DA] mt-4">
                  
                  {/* SHAP Explainability Plot */}
                  <div className="bg-white border border-[#E5E1DA] rounded p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-[#E5E1DA] pb-1.5">
                      <span className="text-[9px] font-bold font-mono text-[#8C8279] uppercase tracking-wider">
                        Explainable AI (SHAP Attribution)
                      </span>
                      <Info className="w-3.5 h-3.5 text-[#B99F72]" />
                    </div>
                    
                    <p className="text-[10px] text-[#8C8279] leading-relaxed">
                      Explains the difference between Baseline ({shap.baseValue}d) and Simulated ({shap.optimizedValue}d) lead times.
                    </p>

                    <div className="space-y-2.5 pt-1">
                      {shap.contributions.map((c, i) => {
                        const val = c.contributionValue;
                        const isReduction = val >= 0; // standard: positive value means it cuts lead time (reduces delay)
                        const colorClass = isReduction ? "bg-emerald-600" : "bg-rose-600";
                        const textColorClass = isReduction ? "text-emerald-700" : "text-rose-700";
                        const formattedVal = isReduction ? `-${val.toFixed(2)} days` : `+${Math.abs(val).toFixed(2)} days`;

                        return (
                          <div key={i} className="space-y-1">
                            <div className="flex justify-between text-[10px] font-sans">
                              <span className="text-[#1A1A1A] font-bold">{c.featureName}</span>
                              <span className={`font-mono font-bold ${textColorClass}`}>{formattedVal}</span>
                            </div>
                            <div className="w-full h-1.5 bg-[#E5E1DA] rounded-full overflow-hidden relative">
                              <div 
                                className={`h-full ${colorClass} rounded-full`} 
                                style={{ 
                                  width: `${Math.min(100, (Math.abs(val) / 3.0) * 100)}%`,
                                }}
                              ></div>
                            </div>
                            <span className="text-[8px] text-[#8C8279] block leading-normal">{c.description}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Monte Carlo Risk Curve Profiler */}
                  <div className="bg-white border border-[#E5E1DA] rounded p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-[#E5E1DA] pb-1.5">
                      <span className="text-[9px] font-bold font-mono text-[#8C8279] uppercase tracking-wider">
                        Monte Carlo Risk Profile (1,000 Runs)
                      </span>
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                    </div>

                    <p className="text-[10px] text-[#8C8279] leading-relaxed">
                      Stochastically simulates transit bottlenecks, terminal backlogs, and extreme labor/weather shocks.
                    </p>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="p-2.5 rounded bg-[#FAF3E7]/40 border border-[#E5E1DA] text-center">
                        <span className="text-[8px] font-mono font-bold text-[#8C8279] block uppercase">P(Delay ≥ 5 Days)</span>
                        <span className={`font-mono text-lg font-bold block mt-1 ${mc.delayProbability > 30 ? "text-rose-700 animate-pulse" : "text-emerald-700"}`}>
                          {mc.delayProbability}%
                        </span>
                        <span className="text-[8px] text-[#8C8279] block mt-0.5">probability of breach</span>
                      </div>

                      <div className="p-2.5 rounded bg-[#FAF3E7]/40 border border-[#E5E1DA] text-center">
                        <span className="text-[8px] font-mono font-bold text-[#8C8279] block uppercase">Value at Risk (VaR)</span>
                        <span className="font-mono text-lg font-bold text-[#1A1A1A] block mt-1">
                          ${mc.valueAtRisk.toFixed(0)}
                        </span>
                        <span className="text-[8px] text-[#8C8279] block mt-0.5">expected penalty / run</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#E5E1DA]/50 space-y-2">
                      <span className="text-[8px] font-mono font-bold text-[#8C8279] uppercase tracking-wider block">
                        Stochastic Percentile Boundaries (Transit Duration)
                      </span>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-1.5 rounded border border-[#E5E1DA] bg-white">
                          <span className="text-[7px] font-mono text-[#8C8279] block uppercase">P10 (Best Case)</span>
                          <span className="font-mono text-[10px] font-bold text-[#1A1A1A]">{mc.p10} days</span>
                        </div>
                        <div className="p-1.5 rounded border border-[#E5E1DA] bg-[#FAF3E7]/40">
                          <span className="text-[7px] font-mono text-[#8C8279] block uppercase">P50 (Median)</span>
                          <span className="font-mono text-[10px] font-bold text-[#B99F72]">{mc.p50} days</span>
                        </div>
                        <div className="p-1.5 rounded border border-[#E5E1DA] bg-white">
                          <span className="text-[7px] font-mono text-[#8C8279] block uppercase">P90 (Worst Case)</span>
                          <span className="font-mono text-[10px] font-bold text-rose-700">{mc.p90} days</span>
                        </div>
                      </div>
                    </div>

                  </div>

                </div>
              );
            })()}

          </motion.div>
        )}
      </div>
    </div>
  );
}
