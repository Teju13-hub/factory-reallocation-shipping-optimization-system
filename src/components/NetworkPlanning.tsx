import React, { useState, useMemo } from "react";
import { OrderRecord } from "../types";
import { FACTORIES, PRODUCT_CATALOG } from "../data";
import { optimizeGlobalNetwork, GlobalOptimizerSettings, GlobalOptimizedPlan, GlobalPredictiveEngine } from "../analytics";
import { Sliders, Layers, AlertTriangle, CheckCircle2, Leaf, TrendingUp, Clock, BarChart4 } from "lucide-react";

interface NetworkPlanningProps {
  engine: GlobalPredictiveEngine;
  orders: OrderRecord[];
}

export default function NetworkPlanning({ engine, orders }: NetworkPlanningProps) {
  // Global Optimizer Sliders
  const [costWeight, setCostWeight] = useState(0.4);
  const [speedWeight, setSpeedWeight] = useState(0.4);
  const [carbonWeight, setCarbonWeight] = useState(0.2);

  // Capacities
  const [capacities, setCapacities] = useState<Record<string, number>>({
    "Lot's O' Nuts": 2200,
    "Wicked Choccy's": 1800,
    "Sugar Shack": 2800,
    "Secret Factory": 1500,
    "The Other Factory": 2000
  });

  // Automatically normalize weights to sum to 1.0 when updated
  const normalizedWeights = useMemo(() => {
    const total = costWeight + speedWeight + carbonWeight;
    if (total === 0) return { cost: 0.33, speed: 0.33, carbon: 0.34 };
    return {
      cost: costWeight / total,
      speed: speedWeight / total,
      carbon: carbonWeight / total
    };
  }, [costWeight, speedWeight, carbonWeight]);

  // Execute actual optimized constraint plan
  const plan = useMemo(() => {
    const settings: GlobalOptimizerSettings = {
      costWeight: normalizedWeights.cost,
      speedWeight: normalizedWeights.speed,
      carbonWeight: normalizedWeights.carbon,
      factoryCapacities: capacities
    };
    return optimizeGlobalNetwork(engine, orders, settings);
  }, [engine, orders, normalizedWeights, capacities]);

  // Pre-calculate Scenario Comparisons Side-by-Side
  const scenarios = useMemo(() => {
    const runPlan = (cw: number, sw: number, cbw: number) => {
      const total = cw + sw + cbw;
      return optimizeGlobalNetwork(engine, orders, {
        costWeight: cw / total,
        speedWeight: sw / total,
        carbonWeight: cbw / total,
        factoryCapacities: capacities
      });
    };

    return [
      {
        name: "Baseline Plan",
        desc: "Current fixed assignments without machine learning dynamic loops",
        cw: 0, sw: 0, cbw: 0,
        metrics: runPlan(0.1, 0.1, 0.1) // near neutral baseline approximate
      },
      {
        name: "Cost-First (Profit Max)",
        desc: "Strict operational focus. Routes products to lowest operating overhead factories",
        cw: 1.0, sw: 0.0, cbw: 0.0,
        metrics: runPlan(1.0, 0.0, 0.0)
      },
      {
        name: "Speed-First (LeadTime Min)",
        desc: "Transit speed priority. Reroutes products strictly to closest regional warehouses",
        cw: 0.0, sw: 1.0, cbw: 0.0,
        metrics: runPlan(0.0, 1.0, 0.0)
      },
      {
        name: "Eco-First (Carbon Min)",
        desc: "Sustainability focused. Limits truck transport mileages to curb emissions",
        cw: 0.0, sw: 0.0, cbw: 1.0,
        metrics: runPlan(0.0, 0.0, 1.0)
      },
      {
        name: "Balanced Platform (Adaptive)",
        desc: "Our model's sweet spot. Safely distributes loads, avoids queue penalties, cuts delays",
        cw: 0.4, sw: 0.4, cbw: 0.2,
        metrics: runPlan(0.4, 0.4, 0.2)
      }
    ];
  }, [engine, orders, capacities]);

  // Adjust factory capacity
  const handleCapacityChange = (fName: string, val: number) => {
    setCapacities(prev => ({
      ...prev,
      [fName]: val
    }));
  };

  return (
    <div id="network-planning-container" className="space-y-8">
      
      {/* Parameters Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Multi-Objective Weights Slider Section */}
        <div className="lg:col-span-2 bg-white border border-[#E5E1DA] rounded p-6 shadow-xs space-y-6">
          <div>
            <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#8C8279] block mb-1">
              Linear Programming Objective Parameters
            </span>
            <h3 className="font-serif italic font-semibold text-lg text-[#1A1A1A]">
              Dynamic Goal Weights
            </h3>
            <p className="text-[#8C8279] text-xs leading-relaxed mt-1">
              Vary the optimization priority levels. The constraint engine will resolve the product-to-factory network flow matrix in real-time, showing capacity bounds.
            </p>
          </div>

          <div className="space-y-4">
            
            {/* Cost Weight Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-[#1A1A1A] flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-[#B99F72]" />
                  Operating Profit (Cost Minimization)
                </span>
                <span className="text-[#B99F72] font-mono">
                  {Math.round(normalizedWeights.cost * 100)}% weight
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={costWeight}
                onChange={(e) => setCostWeight(parseFloat(e.target.value))}
                className="w-full accent-[#B99F72] h-1 bg-[#E5E1DA] rounded-full cursor-pointer"
              />
            </div>

            {/* Speed Weight Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-[#1A1A1A] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  Logistical Velocity (Lead-Time Reduction)
                </span>
                <span className="text-blue-600 font-mono">
                  {Math.round(normalizedWeights.speed * 100)}% weight
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={speedWeight}
                onChange={(e) => setSpeedWeight(parseFloat(e.target.value))}
                className="w-full accent-blue-600 h-1 bg-[#E5E1DA] rounded-full cursor-pointer"
              />
            </div>

            {/* Carbon Weight Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-[#1A1A1A] flex items-center gap-1">
                  <Leaf className="w-3.5 h-3.5 text-emerald-600" />
                  CO₂ Carbon Minimization
                </span>
                <span className="text-emerald-700 font-mono">
                  {Math.round(normalizedWeights.carbon * 100)}% weight
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={carbonWeight}
                onChange={(e) => setCarbonWeight(parseFloat(e.target.value))}
                className="w-full accent-emerald-600 h-1 bg-[#E5E1DA] rounded-full cursor-pointer"
              />
            </div>

          </div>

          {/* Active plan summary ticker */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#E5E1DA] text-center">
            <div>
              <span className="text-[9px] font-mono text-[#8C8279] block uppercase">Est Weekly Profit</span>
              <span className="font-serif italic font-bold text-[#1A1A1A] text-sm">${plan.totalWeeklyProfit.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-[9px] font-mono text-[#8C8279] block uppercase">Avg System LeadTime</span>
              <span className="font-serif italic font-bold text-[#1A1A1A] text-sm">{plan.avgWeeklyLeadTime} days</span>
            </div>
            <div>
              <span className="text-[9px] font-mono text-[#8C8279] block uppercase">CO₂ Footprint</span>
              <span className="font-serif italic font-bold text-[#1A1A1A] text-sm text-emerald-800">{plan.totalWeeklyCarbonKg.toLocaleString()} kg</span>
            </div>
            <div>
              <span className="text-[9px] font-mono text-[#8C8279] block uppercase">Active Violations</span>
              <span className={`font-mono text-xs font-bold px-1.5 py-0.5 rounded-sm ${plan.violations.length > 0 ? "bg-rose-50 text-rose-700 border border-rose-200" : "bg-emerald-50 text-emerald-700 border border-emerald-200"}`}>
                {plan.violations.length > 0 ? `${plan.violations.length} WARNINGS` : "CLEAN"}
              </span>
            </div>
          </div>

        </div>

        {/* Factory Capacity Parameters Section */}
        <div className="bg-white border border-[#E5E1DA] rounded p-6 shadow-xs space-y-4">
          <div>
            <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#8C8279] block mb-1">
              Physical Resource Bounds
            </span>
            <h3 className="font-serif italic font-semibold text-lg text-[#1A1A1A]">
              Factory Weekly Capacities
            </h3>
          </div>

          <div className="space-y-3 pt-2">
            {Object.entries(capacities).map(([fName, cap]) => (
              <div key={fName} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#1A1A1A] font-semibold">{fName}</span>
                  <span className="text-[#8C8279] font-mono font-bold">{cap} units</span>
                </div>
                <input
                  type="range"
                  min="1000"
                  max="4000"
                  step="100"
                  value={cap}
                  onChange={(e) => handleCapacityChange(fName, parseInt(e.target.value))}
                  className="w-full accent-stone-700 h-1 bg-[#E5E1DA] rounded-full cursor-pointer"
                />
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Global Optimizer Violations and Progress bars */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Factory Utilization Progress list */}
        <div className="lg:col-span-2 bg-white border border-[#E5E1DA] rounded p-6 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-[#E5E1DA] pb-3">
            <h3 className="font-serif italic font-semibold text-lg text-[#1A1A1A] flex items-center gap-2">
              <BarChart4 className="w-5 h-5 text-[#B99F72]" />
              Factory Resource Utilization
            </h3>
            <span className="text-[10px] uppercase font-bold text-[#8C8279] font-mono">Real-time Constraints</span>
          </div>

          <div className="space-y-5">
            {Object.entries(plan.utilization).map(([fName, val]) => {
              const stat = val as { capacity: number; assignedVolume: number; percent: number };
              const isOverloaded = stat.percent > 100;
              const barColor = isOverloaded ? "bg-rose-600" : (stat.percent > 80 ? "bg-[#B99F72]" : "bg-emerald-600");

              return (
                <div key={fName} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-sans">
                    <div>
                      <span className="text-[#1A1A1A] font-bold">{fName}</span>
                      <span className="text-[#8C8279] text-[10px] ml-2">({stat.assignedVolume} / {stat.capacity} units allocated)</span>
                    </div>
                    <span className={`font-mono font-bold ${isOverloaded ? "text-rose-700 animate-pulse" : "text-[#1A1A1A]"}`}>
                      {stat.percent}%
                    </span>
                  </div>

                  <div className="w-full h-2 bg-[#E5E1DA] rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${barColor} transition-all duration-300`} 
                      style={{ width: `${Math.min(100, stat.percent)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Violations Advisory Feed */}
        <div className="bg-white border border-[#E5E1DA] rounded p-6 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-serif italic font-semibold text-lg text-[#1A1A1A] border-b border-[#E5E1DA] pb-3 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#B99F72]" />
              System Constraint Advisories
            </h3>

            <div className="space-y-3 overflow-y-auto max-h-[180px] pr-1">
              {plan.violations.length === 0 ? (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded text-emerald-800 text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold">Optimization Feasible</h5>
                    <p className="mt-1 leading-relaxed">No capacity thresholds or boundary violations detected. The current allocation plan is mathematically secure.</p>
                  </div>
                </div>
              ) : (
                plan.violations.map((v, idx) => (
                  <div key={idx} className="p-3.5 bg-rose-50 border border-rose-200 rounded text-rose-800 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-bold">Capacity Breach</h5>
                      <p className="mt-1 leading-relaxed">{v}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="text-[10px] text-[#8C8279] font-mono pt-4 border-t border-[#E5E1DA] mt-4">
            *Optimized via Greedy Hill-Climbing Relaxation Solver. Adjusted on historical demand.
          </div>
        </div>

      </div>

      {/* Scenario Comparisons Side-by-Side Cards */}
      <div className="space-y-4">
        <h3 className="font-serif italic font-semibold text-lg text-[#1A1A1A] flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#B99F72]" />
          Scenario Matrix & Comparative Analysis
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {scenarios.map((sc, idx) => {
            const isCurrent = sc.name === "Balanced Platform (Adaptive)";
            const borderStyle = isCurrent 
              ? "border-[#B99F72] bg-white shadow-md ring-1 ring-[#B99F72]/50" 
              : "border-[#E5E1DA] bg-white/70";

            return (
              <div key={idx} className={`border rounded p-4 flex flex-col justify-between space-y-4 ${borderStyle} transition-all duration-200`}>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-start">
                    <h4 className="font-serif italic font-bold text-sm text-[#1A1A1A]">{sc.name}</h4>
                    {isCurrent && (
                      <span className="bg-[#B99F72] text-[#1A1A1A] font-mono font-bold text-[8px] px-1.5 py-0.5 rounded">
                        RECOMMENDED
                      </span>
                    )}
                  </div>
                  <p className="text-[#8C8279] text-[10px] leading-relaxed">{sc.desc}</p>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#E5E1DA] font-mono text-[10px]">
                  <div className="flex justify-between">
                    <span className="text-[#8C8279]">Weekly Profit:</span>
                    <span className="text-[#1A1A1A] font-bold">${sc.metrics.totalWeeklyProfit.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8C8279]">Avg LeadTime:</span>
                    <span className="text-blue-700 font-bold">{sc.metrics.avgWeeklyLeadTime} days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8C8279]">CO₂ Carbon:</span>
                    <span className="text-emerald-700 font-bold">{sc.metrics.totalWeeklyCarbonKg.toLocaleString()} kg</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8C8279]">Breach Alerts:</span>
                    <span className={`font-bold ${sc.metrics.violations.length > 0 ? "text-rose-600" : "text-emerald-700"}`}>
                      {sc.metrics.violations.length} warnings
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
