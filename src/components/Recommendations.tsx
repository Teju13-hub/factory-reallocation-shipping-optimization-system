/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { ReassignmentRecommendation } from '../types';
import { 
  TrendingUp, 
  ShieldCheck, 
  ShieldAlert, 
  Search, 
  Sparkles, 
  AlertTriangle, 
  ArrowRight,
  Gauge,
  Percent,
  TrendingDown
} from 'lucide-react';

interface RecommendationsProps {
  recommendations: ReassignmentRecommendation[];
  optimizationPriority: number;
}

export default function Recommendations({
  recommendations,
  optimizationPriority
}: RecommendationsProps) {
  const [selectedDivision, setSelectedDivision] = useState<string>('All');
  const [selectedStability, setSelectedStability] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Filter recommendations
  const filteredRecs = useMemo(() => {
    return recommendations.filter(rec => {
      const matchDivision = selectedDivision === 'All' || rec.division === selectedDivision;
      const matchStability = selectedStability === 'All' || rec.stability === selectedStability;
      const matchSearch = rec.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          rec.recommendedFactory.toLowerCase().includes(searchQuery.toLowerCase());
      return matchDivision && matchStability && matchSearch;
    });
  }, [recommendations, selectedDivision, selectedStability, searchQuery]);

  // Risk & Impact analysis cards
  const highRiskWarnings = useMemo(() => {
    return recommendations.filter(rec => rec.stability === 'Low' || rec.profitImpactDollars < -150);
  }, [recommendations]);

  const synergeticWins = useMemo(() => {
    return recommendations.filter(rec => rec.stability === 'High' && rec.leadTimeReductionPercent > 10 && rec.profitImpactDollars > 50);
  }, [recommendations]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 select-none">
      {/* Filters & Aggregate Analytics Panel */}
      <div className="xl:col-span-1 space-y-6">
        <div className="bg-[#F9F7F2] border border-[#E5E1DA] rounded p-5">
          <div className="flex items-center gap-2 mb-4 border-b border-[#E5E1DA] pb-3">
            <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#8C8279]">Filter Parameters</span>
          </div>

          <div className="space-y-4">
            {/* Search Input */}
            <div>
              <label className="text-[#8C8279] text-xs mb-1.5 block font-medium">Search Products</label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#8C8279] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="e.g. Wonka Fudge"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white text-[#1A1A1A] rounded border border-[#D4CFC7] focus:border-[#B99F72] py-2 pl-9 pr-3 text-xs focus:outline-none"
                />
              </div>
            </div>

            {/* Division dropdown */}
            <div>
              <label className="text-[#8C8279] text-xs mb-1.5 block font-medium">Product Division</label>
              <select
                value={selectedDivision}
                onChange={(e) => setSelectedDivision(e.target.value)}
                className="w-full bg-white text-[#1A1A1A] rounded border border-[#D4CFC7] focus:border-[#B99F72] py-2 px-3 text-xs focus:outline-none cursor-pointer"
              >
                <option value="All">All Divisions</option>
                <option value="Chocolate">Chocolate</option>
                <option value="Sugar">Sugar</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Stability dropdown */}
            <div>
              <label className="text-[#8C8279] text-xs mb-1.5 block font-medium">Stability Category</label>
              <select
                value={selectedStability}
                onChange={(e) => setSelectedStability(e.target.value)}
                className="w-full bg-white text-[#1A1A1A] rounded border border-[#D4CFC7] focus:border-[#B99F72] py-2 px-3 text-xs focus:outline-none cursor-pointer"
              >
                <option value="All">All Stabilities</option>
                <option value="High">High Stability</option>
                <option value="Moderate">Moderate Stability</option>
                <option value="Low">Low Stability</option>
              </select>
            </div>
          </div>
        </div>

        {/* Risk & Impact Summary Panel */}
        <div className="bg-[#FAF3E7] border border-[#E5E1DA] rounded p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E5E1DA] pb-2">
            <span className="text-[10px] uppercase tracking-[0.25em] font-bold text-[#B99F72]">System Risk Topology</span>
          </div>

          <div className="space-y-3">
            {/* Highly Synergetic Wins counts */}
            <div className="bg-white border border-[#E5E1DA] p-3 rounded flex items-center justify-between text-xs">
              <span className="text-[#8C8279] font-medium">Synergetic Wins:</span>
              <span className="bg-[#B99F72]/15 text-[#B99F72] font-mono font-bold px-2 py-0.5 border border-[#B99F72]/20">
                {synergeticWins.length} SKUs
              </span>
            </div>

            {/* High-Risk Warnings Count */}
            <div className="bg-white border border-[#E5E1DA] p-3 rounded flex items-center justify-between text-xs">
              <span className="text-[#8C8279] font-medium">High Risk Alerts:</span>
              <span className={`font-mono font-bold px-2 py-0.5 border ${
                highRiskWarnings.length > 0 
                  ? 'bg-rose-50 text-rose-700 border-rose-200' 
                  : 'bg-stone-100 text-stone-500 border-stone-200'
              }`}>
                {highRiskWarnings.length} SKUs
              </span>
            </div>
          </div>

          <p className="text-[10px] text-[#8C8279] leading-relaxed italic">
            *High Risk alerts arise when transitioning factories cuts transit times but increases manufacturing overhead, creating margin pressures. Adjust the optimization priority slider to balance logistics speed and cost safety.
          </p>
        </div>
      </div>

      {/* Main Recommendations Feed Grid */}
      <div className="xl:col-span-3 space-y-6">
        {/* Risk & Impact Alert Cards */}
        {highRiskWarnings.length > 0 && (
          <div className="bg-rose-50 border border-rose-200 p-4 rounded flex flex-col md:flex-row items-start gap-4">
            <div className="p-2 bg-rose-100 rounded text-rose-700 border border-rose-200">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-rose-950 font-serif font-semibold text-sm mb-1 flex items-center gap-2">
                Logistics Warning Panel ({highRiskWarnings.length} Active Warnings)
              </h4>
              <p className="text-rose-800 text-xs leading-relaxed mb-3">
                The predictive simulator identifies that prioritizing delivery speed triggers high margin compression or capacity strain. The following reassignments are flagged as <strong>Low Stability</strong>:
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[140px] overflow-y-auto pr-1">
                {highRiskWarnings.map(rec => (
                  <div key={rec.id} className="bg-white border border-rose-200 p-2.5 rounded flex justify-between items-center text-xs">
                    <div>
                      <strong className="text-[#1A1A1A] block truncate max-w-[140px] font-medium">{rec.productName}</strong>
                      <span className="text-[10px] text-[#8C8279]">to {rec.recommendedFactory}</span>
                    </div>
                    <span className="text-rose-700 font-mono font-bold">
                      Margin drop of ${Math.abs(rec.profitImpactDollars)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Ranked Suggestions List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-[#8C8279] text-xs font-mono uppercase tracking-wider">
              Optimal Reassignment Suggestions
            </h4>
            <span className="text-[#8C8279] text-xs font-mono">
              Showing {filteredRecs.length} Recommendations
            </span>
          </div>

          {filteredRecs.length === 0 ? (
            <div className="bg-white border border-[#E5E1DA] rounded p-8 text-center text-[#8C8279] text-sm">
              No reallocations match the active filter criteria. Adjust search or filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredRecs.map((rec) => {
                const isHighStability = rec.stability === 'High';
                const isLowStability = rec.stability === 'Low';
                
                return (
                  <div
                    key={rec.id}
                    className="bg-white border border-[#E5E1DA] hover:border-[#8C8279] rounded p-5 transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Product Header Row */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <span className="text-[10px] bg-[#FAF3E7] text-[#B99F72] px-1.5 py-0.5 rounded font-mono uppercase border border-[#B99F72]/20 mb-1.5 inline-block font-semibold">
                            {rec.division}
                          </span>
                          <h5 className="font-serif italic font-semibold text-base text-[#1A1A1A] tracking-tight">
                            {rec.productName}
                          </h5>
                        </div>

                        {/* Stability Indicator Badge */}
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded flex items-center gap-1 uppercase font-mono ${
                          isHighStability 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                            : (isLowStability ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-[#FAF3E7] text-[#8C8279] border border-[#D4CFC7]')
                        }`}>
                          {isHighStability ? <ShieldCheck className="w-3 h-3" /> : (isLowStability ? <ShieldAlert className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />)}
                          {rec.stability} Stability
                        </span>
                      </div>

                      {/* Route Assignment Flow */}
                      <div className="flex items-center gap-2 bg-[#F9F7F2] py-2 px-3 border border-[#E5E1DA] rounded mb-4 text-xs font-mono">
                        <span className="text-[#8C8279] truncate max-w-[110px]">{rec.currentFactory}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#8C8279] shrink-0" />
                        <span className="text-[#B99F72] truncate font-bold max-w-[110px]">{rec.recommendedFactory}</span>
                      </div>

                      <p className="text-[#8C8279] text-xs mb-4 leading-relaxed font-sans">
                        {rec.reason}
                      </p>
                    </div>

                    {/* Operational metrics grid */}
                    <div className="grid grid-cols-3 gap-2 bg-[#FAF3E7]/50 p-3 rounded border border-[#E5E1DA] text-center">
                      <div>
                        <span className="text-[9px] text-[#8C8279] block mb-0.5 font-mono uppercase">Lead Time Gain</span>
                        <span className="text-xs font-bold text-emerald-700 font-mono">
                          -{rec.leadTimeReductionPercent}%
                        </span>
                      </div>
                      
                      <div>
                        <span className="text-[9px] text-[#8C8279] block mb-0.5 font-mono uppercase">Financial Impact</span>
                        <span className={`text-xs font-bold font-mono ${rec.profitImpactDollars >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {rec.profitImpactDollars >= 0 ? `+$${rec.profitImpactDollars}` : `-$${Math.abs(rec.profitImpactDollars)}`}
                        </span>
                      </div>

                      <div>
                        <span className="text-[9px] text-[#8C8279] block mb-0.5 font-mono uppercase">Confidence</span>
                        <span className="text-xs font-semibold text-[#1A1A1A] font-mono">
                          {rec.confidenceScore}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
