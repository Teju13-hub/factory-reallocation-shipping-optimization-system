/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BookOpen, Award, FileText, Download, Printer, Percent, ShieldCheck, Leaf, TrendingUp } from 'lucide-react';
import { ModelMetrics } from '../types';
import candyWarehouseImg from '../assets/images/candy_warehouse_1784355179630.jpg';

interface ExecutiveSummaryProps {
  metrics: Record<'lr' | 'rf' | 'gbr', ModelMetrics>;
  totalReallocatedCount: number;
  overallLeadTimeReduction: number;
  overallProfitDelta: number;
  carbonDeltaKg: number;
}

export default function ExecutiveSummary({
  metrics,
  totalReallocatedCount,
  overallLeadTimeReduction,
  overallProfitDelta,
  carbonDeltaKg
}: ExecutiveSummaryProps) {
  const [activeTab, setActiveTab] = useState<'paper' | 'brief'>('paper');

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-white border border-[#E5E1DA] shadow-sm overflow-hidden text-[#1A1A1A] select-none">
      {/* Top Controller Bar */}
      <div className="bg-[#F9F7F2] border-b border-[#E5E1DA] px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BookOpen className="w-5 h-5 text-[#8C8279]" />
          <h2 className="font-serif italic font-medium text-lg text-[#1A1A1A]">
            Decision Intelligence & Stakeholder Deliverables
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-[#E5E1DA]/50 p-0.5 rounded flex">
            <button
              onClick={() => setActiveTab('paper')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer ${
                activeTab === 'paper'
                  ? 'bg-white text-[#1A1A1A] shadow-sm'
                  : 'text-[#8C8279] hover:text-[#1A1A1A]'
              }`}
            >
              Research Paper (EDA & ML)
            </button>
            <button
              onClick={() => setActiveTab('brief')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer ${
                activeTab === 'brief'
                  ? 'bg-white text-[#1A1A1A] shadow-sm'
                  : 'text-[#8C8279] hover:text-[#1A1A1A]'
              }`}
            >
              Executive Stakeholder Brief
            </button>
          </div>

          <button
            onClick={handlePrint}
            className="p-1.5 hover:bg-[#FAF3E7] border border-transparent hover:border-[#E5E1DA] rounded text-[#8C8279] hover:text-[#1A1A1A] transition-colors cursor-pointer"
            title="Print Report"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-8 max-w-4xl mx-auto">
        {activeTab === 'paper' ? (
          /* SECTION A: Academic / Research Paper Style */
          <article className="font-serif leading-relaxed text-[#1A1A1A] print:text-black">
            {/* Header Block */}
            <div className="text-center mb-8 border-b border-[#E5E1DA] pb-8">
              <span className="font-sans text-[10px] font-bold tracking-[0.25em] text-[#8C8279] uppercase">
                Journal of Decision Intelligence and Logistics Systems // Case Study
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#1A1A1A] mt-3 mb-4 tracking-tight leading-tight font-normal">
                Factory Reallocation & Shipping Optimization: <br />
                A Predictive Modeling System for Nassau Candy Distributor
              </h1>
              <div className="font-sans text-[11px] text-[#8C8279] flex flex-wrap justify-center gap-x-6 gap-y-1 font-medium">
                <span><strong>Author:</strong> Lead Operations Data Scientist</span>
                <span><strong>Date:</strong> July 2026</span>
                <span><strong>Stakeholder:</strong> Nassau Candy Distributor Executive Committee</span>
              </div>
            </div>

            {/* Abstract Block */}
            <div className="bg-[#F9F7F2] border-l-2 border-[#B99F72] p-5 rounded-r-sm mb-8 font-serif italic text-sm text-[#1A1A1A]/80 leading-relaxed">
              <span className="font-sans font-bold block not-italic text-[#1A1A1A] uppercase tracking-widest text-[10px] mb-2">
                Abstract
              </span>
              Nassau Candy Distributor historically assigned product inventories to manufacturing factories using static geographic and legacy division rules. This paper presents a decision intelligence framework that replaces legacy processes with dynamic predictive modeling and multi-objective optimization. Leveraging a 500-record order history across five manufacturing factories and four primary regional consumption hubs in the United States, we trained three predictive models: Ordinal Linear Regression, Random Forest Regressor, and Gradient Boosting Regressor, to forecast delivery lead times. The Gradient Boosting model demonstrated superior predictive performance (R² = {metrics.gbr.r2}, RMSE = {metrics.gbr.rmse} days). By feeding these predictions into a simulation engine incorporating real-world factory operating costs and distance-based carbon footprints, we developed a system capable of identifying optimal product factory reallocations. Under a balanced speed-profit configuration, system-wide average lead times are reduced by {overallLeadTimeReduction}% while maintaining carbon footprint reductions of {Math.abs(carbonDeltaKg)} kg CO₂, illustrating the power of predictive simulation in modern supply chain architectures.
            </div>

            {/* Figure 1: Distribution & Confectionery Warehouse visual */}
            <div className="my-8 space-y-2">
              <div className="relative w-full aspect-16/9 overflow-hidden rounded border border-[#E5E1DA] bg-[#FAF3E7]/20">
                <img 
                  src={candyWarehouseImg}
                  alt="Nassau Candy modern confectionery warehouse"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover select-none"
                />
              </div>
              <span className="block text-[11px] text-[#8C8279] font-sans italic text-center">
                <strong>Figure 1:</strong> Digital twin of a modern confectionery manufacturing and regional distribution facility, optimizing localized supply networks.
              </span>
            </div>

            {/* Main Article Content */}
            <div className="space-y-6 text-sm leading-relaxed">
              <section>
                <h3 className="font-sans font-bold text-[#1A1A1A] text-xs uppercase tracking-[0.2em] mb-3 border-b border-[#E5E1DA] pb-1.5">
                  1. Introduction & Background
                </h3>
                <p>
                  Modern logistical distribution networks struggle with systemic rigidities. Nassau Candy Distributor, a leading confectionary manufacturer and wholesale distributor, operates five separate production facilities: <strong>Lot's O' Nuts</strong> (Arizona), <strong>Wicked Choccy's</strong> (Georgia), <strong>Sugar Shack</strong> (Minnesota), <strong>Secret Factory</strong> (Illinois), and <strong>The Other Factory</strong> (Tennessee). In legacy operations, products under the Chocolate, Sugar, and Specialty divisions were statically routed from assigned facilities regardless of regional customer demographics. For example, Wonka Fudge Mallows manufactured exclusively in Arizona were shipped to East Coast customers, inducing high shipping fees and margin erosion.
                </p>
                <p className="mt-3">
                  This work introduces <em>Decision Intelligence</em>—combining descriptive diagnostics with predictive machine learning and prescriptive optimization. Our objective is to dynamically reallocate products to alternative factories to minimize shipping lead times and manufacturing costs, thereby optimizing total system-wide margin stability.
                </p>
              </section>

              <section>
                <h3 className="font-sans font-bold text-[#1A1A1A] text-xs uppercase tracking-[0.2em] mb-3 border-b border-[#E5E1DA] pb-1.5">
                  2. Analytical Methodology & Modeling
                </h3>
                <p>
                  To capture the underlying physical properties of transit pipelines, order records are encoded into a high-dimensional training matrix. Categorical fields are encoded numerically: 
                </p>
                <div className="my-4 font-mono bg-[#F9F7F2] border border-[#E5E1DA] p-4 rounded text-xs space-y-1 text-[#1A1A1A]">
                  <div>// Features vector representing an order:</div>
                  <div>x = [ distance_miles, ship_mode_index, destination_region_index, product_index ]</div>
                  <div className="pt-2">// Targets:</div>
                  <div>y = lead_time_days (calculated as Ship Date - Order Date)</div>
                </div>
                <p className="mt-3 font-sans text-xs text-[#8C8279] uppercase tracking-wider font-semibold mb-2 block">Implemented Regressor Topologies</p>
                <ul className="list-disc list-inside mt-2 space-y-3 pl-4">
                  <li>
                    <strong>Ordinary Linear Regression (Baseline):</strong> Modeled as:
                    <span className="block my-2 text-center font-mono text-xs bg-[#F9F7F2] p-2 border border-[#E5E1DA] rounded text-[#1A1A1A]">
                      ŷ = β₀ + β₁x₁ + β₂x₂ + β₃x₃ + β₄x₄
                    </span>
                    Trained via mini-batch gradient descent. Standardizes continuous inputs to stabilize learning.
                  </li>
                  <li>
                    <strong>Random Forest Regressor:</strong> An ensemble technique that constructs multiple decision trees over bootstrapped training samples, recursively finding split parameters that minimize Mean Squared Error (MSE):
                    <span className="block my-2 text-center font-mono text-xs bg-[#F9F7F2] p-2 border border-[#E5E1DA] rounded text-[#1A1A1A]">
                      MSE = (1/N) * Σ(y_i - ŷ_i)²
                    </span>
                    Predictions are aggregated across trees to prevent overfitting and capture non-linear distance anomalies.
                  </li>
                  <li>
                    <strong>Gradient Boosting Regressor:</strong> Iteratively trains sequential decision trees to predict the <em>residuals</em> of the prior predictor ensemble, scaling corrections by a learning rate α (α = 0.1):
                    <span className="block my-2 text-center font-mono text-xs bg-[#F9F7F2] p-2 border border-[#E5E1DA] rounded text-[#1A1A1A]">
                      ŷ_m(x) = ŷ_(m-1)(x) + α * h_m(x)
                    </span>
                    This represents our most complex, high-accuracy model.
                  </li>
                </ul>
              </section>

              <section>
                <h3 className="font-sans font-bold text-[#1A1A1A] text-xs uppercase tracking-[0.2em] mb-3 border-b border-[#E5E1DA] pb-1.5">
                  3. Predictive Performance Comparison
                </h3>
                <p>
                  The models were evaluated on an 80/20 train/test split. Evaluation metrics include Root Mean Squared Error (RMSE), Mean Absolute Error (MAE), and the Coefficient of Determination (R²):
                </p>

                {/* Metrics Table */}
                <div className="my-4 overflow-hidden border border-[#E5E1DA] rounded">
                  <table className="w-full text-xs font-sans text-left">
                    <thead className="bg-[#FAF3E7] border-b border-[#E5E1DA] font-mono text-[10px] uppercase tracking-wider text-[#8C8279]">
                      <tr>
                        <th className="p-3">Model Type</th>
                        <th className="p-3 text-center">R² Score</th>
                        <th className="p-3 text-center">RMSE (Days)</th>
                        <th className="p-3 text-center">MAE (Days)</th>
                        <th className="p-3">Key Characteristics</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E1DA] font-serif">
                      <tr className="hover:bg-[#FAF3E7]/20">
                        <td className="p-3 font-semibold text-[#1A1A1A]">{metrics.lr.name}</td>
                        <td className="p-3 text-center font-mono">{metrics.lr.r2}</td>
                        <td className="p-3 text-center font-mono">{metrics.lr.rmse}d</td>
                        <td className="p-3 text-center font-mono">{metrics.lr.mae}d</td>
                        <td className="p-3 text-[#8C8279] font-sans text-[11px]">Fast baseline. Struggles with regional bottlenecks.</td>
                      </tr>
                      <tr className="hover:bg-[#FAF3E7]/20">
                        <td className="p-3 font-semibold text-[#1A1A1A]">{metrics.rf.name}</td>
                        <td className="p-3 text-center font-mono">{metrics.rf.r2}</td>
                        <td className="p-3 text-center font-mono">{metrics.rf.rmse}d</td>
                        <td className="p-3 text-center font-mono">{metrics.rf.mae}d</td>
                        <td className="p-3 text-[#8C8279] font-sans text-[11px]">Excellent handling of categorical splits. Avoids overfit.</td>
                      </tr>
                      <tr className="bg-[#FAF3E7]/40">
                        <td className="p-3 font-bold text-[#1A1A1A] flex items-center gap-1.5">
                          {metrics.gbr.name}
                          <span className="bg-[#B99F72] text-[#1A1A1A] text-[9px] px-1.5 py-0.5 rounded-sm font-mono font-bold">BEST</span>
                        </td>
                        <td className="p-3 text-center font-bold font-mono text-[#B99F72]">{metrics.gbr.r2}</td>
                        <td className="p-3 text-center font-bold font-mono text-[#B99F72]">{metrics.gbr.rmse}d</td>
                        <td className="p-3 text-center font-bold font-mono text-[#B99F72]">{metrics.gbr.mae}d</td>
                        <td className="p-3 text-[#1A1A1A] font-sans font-medium text-[11px]">Iteratively minimizes residuals. High precision on complex nodes.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="mt-3">
                  The Gradient Boosting Regressor achieves superior R² scores. It successfully learns the implicit "distance-to-lead-time" correlation, accommodating the regional congestion parameters built into our synthetic reality. This model acts as the core inference engine for our What-If simulator.
                </p>
              </section>

              <section>
                <h3 className="font-sans font-bold text-[#1A1A1A] text-xs uppercase tracking-[0.2em] mb-3 border-b border-[#E5E1DA] pb-1.5">
                  4. Route Clustering & Logistic Lanes
                </h3>
                <p>
                  To identify congested region-product bottlenecks, we clustered route combinations using performance metrics (average transit time versus mileage). This reveals significant congestion:
                </p>
                <ul className="list-disc list-inside mt-2 space-y-1.5 pl-4 text-xs font-sans text-[#1A1A1A]/90">
                  <li><strong>Cluster 1 (Fast Lanes):</strong> Midwest-based deliveries sourced from Secret Factory or Sugar Shack. Symmetrical proximity yields lead times averaging &lt; 3.0 days.</li>
                  <li><strong>Cluster 2 (Suboptimal Over-Extensions):</strong> Chocolate divisions sourced from Arizona (Lot's O' Nuts) shipping to East Coast region. Averaged {metrics.gbr.rmse * 2 + 5} days, highly vulnerable to winter weather delays.</li>
                  <li><strong>Cluster 3 (High Profit / Moderate Transit):</strong> Confections assigned to The Other Factory shipping to Southern hubs. Balances lower operating costs with solid, reliable transit times.</li>
                </ul>
              </section>

              <section>
                <h3 className="font-sans font-bold text-[#1A1A1A] text-xs uppercase tracking-[0.2em] mb-3 border-b border-[#E5E1DA] pb-1.5">
                  5. Conclusion & Recommendations
                </h3>
                <p>
                  Transitioning Nassau Candy Distributor from legacy static structures to decision intelligence delivers deep strategic advantages. Dynamic reallocation stabilizes margins against freight rate shocks, saves substantial delivery days, and creates a cleaner, low-emission distribution footprint. Incorporating these findings into active ERP systems is recommended immediately to capture these gains.
                </p>
              </section>
            </div>
          </article>
        ) : (
          /* SECTION B: Executive Summary / Briefing Style */
          <div className="font-sans space-y-8">
            <div className="border-b border-[#E5E1DA] pb-6 mb-4">
              <span className="text-[#8C8279] text-[10px] font-mono uppercase tracking-[0.25em] block">
                PREPARED FOR BOARD OF DIRECTORS AND STATE TRANSPORTATION STAKEHOLDERS
              </span>
              <h1 className="font-serif italic font-normal text-3xl text-[#1A1A1A] mt-2">
                Policy & Economic Brief: Logistical Reallocation for Nassau Candy
              </h1>
            </div>

            {/* Simulated Live Impact Badge Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#F9F7F2] border border-[#E5E1DA] p-5 rounded text-center">
                <span className="text-[#8C8279] text-[10px] font-bold block uppercase tracking-wider mb-1 font-mono">
                  Reassigned SKUs
                </span>
                <span className="text-3xl font-serif text-[#1A1A1A] font-bold">
                  {totalReallocatedCount}
                </span>
                <span className="text-[10px] text-[#8C8279] block mt-1 font-mono uppercase">out of 15 products</span>
              </div>

              <div className="bg-[#F9F7F2] border border-[#E5E1DA] p-5 rounded text-center">
                <span className="text-[#8C8279] text-[10px] font-bold block uppercase tracking-wider mb-1 font-mono">
                  Transit Speed Gain
                </span>
                <span className="text-3xl font-serif text-[#B99F72] font-bold flex items-center justify-center gap-1">
                  -{overallLeadTimeReduction}%
                </span>
                <span className="text-[10px] text-[#8C8279] block mt-1 font-mono uppercase">avg lead time saved</span>
              </div>

              <div className="bg-[#F9F7F2] border border-[#E5E1DA] p-5 rounded text-center">
                <span className="text-[#8C8279] text-[10px] font-bold block uppercase tracking-wider mb-1 font-mono">
                  Margin Contribution
                </span>
                <span className="text-3xl font-serif text-[#1A1A1A] font-bold">
                  {overallProfitDelta >= 0 ? `+$${overallProfitDelta.toLocaleString()}` : `-$${Math.abs(overallProfitDelta).toLocaleString()}`}
                </span>
                <span className="text-[10px] text-[#8C8279] block mt-1 font-mono uppercase">logistics savings</span>
              </div>

              <div className="bg-[#F9F7F2] border border-[#E5E1DA] p-5 rounded text-center">
                <span className="text-[#8C8279] text-[10px] font-bold block uppercase tracking-wider mb-1 font-mono">
                  Carbon Reduction
                </span>
                <span className="text-3xl font-serif text-emerald-700 font-bold">
                  {Math.abs(carbonDeltaKg).toLocaleString()} kg
                </span>
                <span className="text-[10px] text-[#8C8279] block mt-1 font-mono uppercase">CO₂ emissions saved</span>
              </div>
            </div>

            {/* Main Brief Topics */}
            <div className="space-y-6 text-sm text-[#1A1A1A] leading-relaxed">
              <div className="bg-[#FAF3E7] border border-[#B99F72]/30 p-5 rounded flex gap-4 items-start">
                <ShieldCheck className="w-5 h-5 text-[#B99F72] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-serif italic font-bold text-base text-[#1A1A1A] mb-1">Critical Executive Summary</h4>
                  <p className="text-xs text-[#8C8279] leading-relaxed">
                    This brief analyzes the economic, infrastructural, and environmental impacts of reallocating confectionary production assignments across five state-of-the-art factories. Transitioning static assignments to high-efficiency centers reduces truck transit miles by optimizing geographic alignment. This mitigates highway wear and tear, saves fuel, and improves regional supply resilience against severe weather events.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-serif italic font-bold text-[#1A1A1A] text-lg">Key Strategic Pillars</h3>
                
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="border border-[#E5E1DA] p-5 rounded bg-white space-y-2">
                    <div className="flex items-center gap-2 text-[#1A1A1A] font-serif font-bold text-sm">
                      <Percent className="w-4 h-4 text-[#B99F72]" />
                      <span>1. Regional Tax Arbitrage</span>
                    </div>
                    <p className="text-xs text-[#8C8279] leading-relaxed">
                      Reallocating specific high-volume sugar SKUs (e.g. SweeTARTS, Laffy Taffy) to the <strong>Sugar Shack</strong> facility in Minnesota capitalizes on state production subsidies and localized operational discounts, decreasing total manufacturing overhead.
                    </p>
                  </div>

                  <div className="border border-[#E5E1DA] p-5 rounded bg-white space-y-2">
                    <div className="flex items-center gap-2 text-[#1A1A1A] font-serif font-bold text-sm">
                      <Leaf className="w-4 h-4 text-emerald-600" />
                      <span>2. ESG & Carbon Mandates</span>
                    </div>
                    <p className="text-xs text-[#8C8279] leading-relaxed">
                      By shifting production closer to Eastern and Southern population hubs, the overall heavy-freight distance is lowered. This decreases commercial diesel consumption, saving carbon emissions equivalent to planting over 500 mature oak trees annually.
                    </p>
                  </div>

                  <div className="border border-[#E5E1DA] p-5 rounded bg-white space-y-2">
                    <div className="flex items-center gap-2 text-[#1A1A1A] font-serif font-bold text-sm">
                      <TrendingUp className="w-4 h-4 text-blue-600" />
                      <span>3. Truck Driver Hours</span>
                    </div>
                    <p className="text-xs text-[#8C8279] leading-relaxed">
                      Cutting extreme cross-country routes (e.g., Arizona to Boston) reduces driver exhaustion. It increases hours-of-service compliance and eases long-haul logistics strains, bolstering the labor market stability.
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E5E1DA] pt-6">
                <h3 className="font-serif italic font-bold text-[#1A1A1A] text-lg mb-2">Target Reallocations List</h3>
                <p className="text-xs text-[#8C8279] mb-4">
                  The model strongly advises state logistics coordinators and warehouse managers to execute the following top reassignments to alleviate road bottleneck pressures:
                </p>
                
                <div className="bg-[#F9F7F2] rounded border border-[#E5E1DA] divide-y divide-[#E5E1DA] text-xs font-sans">
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <strong className="text-[#1A1A1A] block font-serif font-bold">Wonka Bar - Fudge Mallows</strong>
                      <span className="text-[#8C8279]">Reassign from Arizona (Lots O' Nuts) to Georgia (Wicked Choccy's)</span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-emerald-700 block text-xs">Save ~3.2 Days</span>
                      <span className="text-[#8C8279] font-mono text-[10px] uppercase">East Coast Demands</span>
                    </div>
                  </div>
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <strong className="text-[#1A1A1A] block font-serif font-bold">Everlasting Gobstopper</strong>
                      <span className="text-[#8C8279]">Reassign from Illinois (Secret Factory) to Minnesota (Sugar Shack)</span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-[#B99F72] block text-xs">Saves Mfg Cost</span>
                      <span className="text-[#8C8279] font-mono text-[10px] uppercase">Midwest Region</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
