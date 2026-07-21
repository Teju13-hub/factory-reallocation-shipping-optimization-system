import React, { useState, useMemo } from "react";
import { OrderRecord } from "../types";
import { PRODUCT_CATALOG } from "../data";
import { generateDemandForecast } from "../analytics";
import { TrendingUp, ShieldCheck, Activity, Layers, Calendar, ChevronRight } from "lucide-react";

interface DemandForecasterProps {
  orders: OrderRecord[];
}

export default function DemandForecaster({ orders }: DemandForecasterProps) {
  const [selectedProduct, setSelectedProduct] = useState(PRODUCT_CATALOG[0].productName);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Generate 24 weeks total of data: 12 historical actuals, 12 predictions
  const forecastData = useMemo(() => {
    return generateDemandForecast(orders, selectedProduct, 12);
  }, [orders, selectedProduct]);

  // Statistics
  const stats = useMemo(() => {
    const historicals = forecastData.filter(d => d.historicalDemand > 0);
    const predictions = forecastData.filter(d => d.predictedDemand > 0);

    const avgHistorical = Math.round(historicals.reduce((s, d) => s + d.historicalDemand, 0) / historicals.length);
    const avgPredicted = Math.round(predictions.reduce((s, d) => s + d.predictedDemand, 0) / predictions.length);
    
    const peakForecast = Math.max(...predictions.map(d => d.predictedDemand));
    const safetyStock = predictions[0]?.safetyStockRecommend || 35;

    return {
      avgHistorical,
      avgPredicted,
      peakForecast,
      safetyStock,
      reorderPoint: Math.round(avgPredicted * 1.5 + safetyStock) // ~1.5 weeks lead time reorder point
    };
  }, [forecastData]);

  // SVG Chart calculation parameters
  const padding = { top: 30, right: 20, bottom: 40, left: 55 };
  const chartHeight = 260;
  const chartWidth = 700;

  const maxVal = useMemo(() => {
    const vals = forecastData.map(d => 
      Math.max(d.historicalDemand, d.predictedDemand, d.upperConfidence)
    );
    return Math.ceil(Math.max(...vals, 100) / 50) * 50; // round up to multiple of 50
  }, [forecastData]);

  // Convert value to Y pixel position
  const getY = (val: number) => {
    const innerHeight = chartHeight - padding.top - padding.bottom;
    return chartHeight - padding.bottom - (val / maxVal) * innerHeight;
  };

  // Convert index to X pixel position
  const getX = (idx: number) => {
    const innerWidth = chartWidth - padding.left - padding.right;
    return padding.left + (idx / (forecastData.length - 1)) * innerWidth;
  };

  // Generate path coordinates
  const historicalPathPoints = useMemo(() => {
    return forecastData
      .map((d, i) => d.historicalDemand > 0 ? `${getX(i)},${getY(d.historicalDemand)}` : "")
      .filter(Boolean)
      .join(" ");
  }, [forecastData, maxVal]);

  const predictedPathPoints = useMemo(() => {
    // Start predicting path exactly where historical actual ends (Wk -1)
    const lastHistIdx = forecastData.findIndex(d => d.predictedDemand > 0) - 1;
    const startPoint = lastHistIdx >= 0 
      ? `${getX(lastHistIdx)},${getY(forecastData[lastHistIdx].historicalDemand)}` 
      : "";

    const futurePoints = forecastData
      .map((d, i) => d.predictedDemand > 0 ? `${getX(i)},${getY(d.predictedDemand)}` : "")
      .filter(Boolean);

    return [startPoint, ...futurePoints].filter(Boolean).join(" ");
  }, [forecastData, maxVal]);

  // Generate area points for 95% Confidence Band
  const confidenceAreaPoints = useMemo(() => {
    const firstPredIdx = forecastData.findIndex(d => d.predictedDemand > 0);
    if (firstPredIdx === -1) return "";

    const upperLine: string[] = [];
    const lowerLine: string[] = [];

    // Anchor at last actual week
    const lastActualIdx = firstPredIdx - 1;
    if (lastActualIdx >= 0) {
      const x = getX(lastActualIdx);
      const y = getY(forecastData[lastActualIdx].historicalDemand);
      upperLine.push(`${x},${y}`);
      lowerLine.unshift(`${x},${y}`);
    }

    for (let i = firstPredIdx; i < forecastData.length; i++) {
      const d = forecastData[i];
      upperLine.push(`${getX(i)},${getY(d.upperConfidence)}`);
      lowerLine.unshift(`${getX(i)},${getY(d.lowerConfidence)}`);
    }

    return [...upperLine, ...lowerLine].join(" ");
  }, [forecastData, maxVal]);

  const gridYLines = [0, maxVal * 0.25, maxVal * 0.5, maxVal * 0.75, maxVal];

  return (
    <div id="demand-forecaster-tab" className="bg-white border border-[#E5E1DA] rounded p-6 shadow-xs space-y-6">
      
      {/* Tab Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E5E1DA] pb-4">
        <div>
          <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#8C8279] block mb-1">
            Predictive Inventory Planning
          </span>
          <h2 className="font-serif italic font-semibold text-xl text-[#1A1A1A] flex items-center gap-2">
            Auto-Regressive Seasonal Demand Forecast
          </h2>
        </div>

        {/* Product selector dropdown */}
        <div className="flex items-center gap-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-[#8C8279]">
            Target Stock Line:
          </label>
          <select
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
            className="text-xs bg-[#FAF3E7] hover:bg-[#FAF3E7]/80 border border-[#B99F72]/30 px-3 py-2 rounded focus:outline-none focus:border-[#B99F72] text-[#1A1A1A] font-semibold cursor-pointer"
          >
            {PRODUCT_CATALOG.map((p) => (
              <option key={p.productName} value={p.productName}>
                {p.productName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Forecast statistics Bento-Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        <div className="bg-[#FAF3E7]/40 p-4 rounded border border-[#E5E1DA] flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-wider text-[#8C8279] font-semibold font-mono">Avg Historical Runrate</span>
            <Activity className="w-4 h-4 text-[#8C8279]" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-serif font-bold text-[#1A1A1A] font-mono">{stats.avgHistorical}</span>
            <span className="text-[#8C8279] text-[10px] block mt-0.5">units / week average</span>
          </div>
        </div>

        <div className="bg-[#FAF3E7]/40 p-4 rounded border border-[#E5E1DA] flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-wider text-[#B99F72] font-semibold font-mono">Forecast Weekly Mean</span>
            <TrendingUp className="w-4 h-4 text-[#B99F72]" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-serif font-bold text-[#B99F72] font-mono">{stats.avgPredicted}</span>
            <span className="text-[#8C8279] text-[10px] block mt-0.5">predicted future weekly units</span>
          </div>
        </div>

        <div className="bg-[#FAF3E7]/40 p-4 rounded border border-[#E5E1DA] flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-semibold font-mono">Safety Stock Recommendation</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-serif font-bold text-emerald-800 font-mono">{stats.safetyStock}</span>
            <span className="text-[#8C8279] text-[10px] block mt-0.5">protective warehouse reserve</span>
          </div>
        </div>

        <div className="bg-[#FAF3E7]/40 p-4 rounded border border-[#E5E1DA] flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-wider text-[#1A1A1A] font-semibold font-mono">Dynamic Reorder Threshold</span>
            <Layers className="w-4 h-4 text-[#1A1A1A]" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-serif font-bold text-[#1A1A1A] font-mono">{stats.reorderPoint}</span>
            <span className="text-[#8C8279] text-[10px] block mt-0.5">Trigger replenishment at this stock</span>
          </div>
        </div>

      </div>

      {/* Custom Interactive SVG Chart Area */}
      <div className="border border-[#E5E1DA] rounded bg-white p-5 space-y-4">
        
        {/* Chart Legend */}
        <div className="flex flex-wrap items-center gap-6 justify-center text-[10px] font-mono font-bold text-[#8C8279] border-b border-[#E5E1DA]/60 pb-3">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 bg-[#8C8279]"></div>
            <span>HISTORICAL ACTUAL DEMAND</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 border-t border-dashed border-[#B99F72] bg-[#B99F72]"></div>
            <span>WINTERS COEF FORECAST</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 bg-[#B99F72]/15 border border-[#B99F72]/30"></div>
            <span>95% DEMAND CONFIDENCE ENVELOPE</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 bg-emerald-500"></div>
            <span>RESERVE SAFETY STOCK</span>
          </div>
        </div>

        {/* Responsive Container */}
        <div className="w-full overflow-x-auto select-none">
          <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full min-w-[650px] h-[260px] overflow-visible">
            
            {/* Definitions for Gradients */}
            <defs>
              <linearGradient id="gridGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#B99F72" stopOpacity="0.05" />
                <stop offset="100%" stopColor="#B99F72" stopOpacity="0.00" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            {gridYLines.map((yVal, i) => (
              <g key={i} className="opacity-40">
                <line
                  x1={padding.left}
                  y1={getY(yVal)}
                  x2={chartWidth - padding.right}
                  y2={getY(yVal)}
                  stroke="#E5E1DA"
                  strokeWidth={1}
                />
                <text
                  x={padding.left - 8}
                  y={getY(yVal) + 4}
                  textAnchor="end"
                  className="font-mono text-[9px] fill-[#8C8279] font-bold"
                >
                  {yVal}
                </text>
              </g>
            ))}

            {/* Vertical midline separating actuals from forecasts */}
            {(() => {
              const borderIdx = forecastData.findIndex(d => d.predictedDemand > 0);
              if (borderIdx !== -1) {
                const x = getX(borderIdx - 0.5);
                return (
                  <g>
                    <line
                      x1={x}
                      y1={padding.top}
                      x2={x}
                      y2={chartHeight - padding.bottom}
                      stroke="#8C8279"
                      strokeDasharray="2,4"
                      strokeWidth={1.5}
                      className="opacity-60"
                    />
                    <text
                      x={x - 6}
                      y={padding.top + 10}
                      textAnchor="end"
                      className="font-mono text-[8px] fill-[#8C8279] font-bold uppercase tracking-wider"
                    >
                      History
                    </text>
                    <text
                      x={x + 6}
                      y={padding.top + 10}
                      textAnchor="start"
                      className="font-mono text-[8px] fill-[#B99F72] font-bold uppercase tracking-wider"
                    >
                      Projection
                    </text>
                  </g>
                );
              }
              return null;
            })()}

            {/* Shaded Area for 95% Confidence Band */}
            {confidenceAreaPoints && (
              <polygon
                points={confidenceAreaPoints}
                className="fill-[#B99F72]/12 stroke-none"
              />
            )}

            {/* Shaded line for Safety Stock reserves */}
            {(() => {
              const firstPredIdx = forecastData.findIndex(d => d.predictedDemand > 0);
              if (firstPredIdx !== -1) {
                const safetyPoints = forecastData
                  .map((d, i) => i >= firstPredIdx ? `${getX(i)},${getY(d.safetyStockRecommend)}` : "")
                  .filter(Boolean)
                  .join(" ");

                return safetyPoints ? (
                  <polyline
                    points={safetyPoints}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth={1.5}
                    strokeDasharray="4,4"
                  />
                ) : null;
              }
            })()}

            {/* Historical Actuals Line */}
            {historicalPathPoints && (
              <polyline
                points={historicalPathPoints}
                fill="none"
                stroke="#8C8279"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            )}

            {/* Forecast Line */}
            {predictedPathPoints && (
              <polyline
                points={predictedPathPoints}
                fill="none"
                stroke="#B99F72"
                strokeWidth={2.5}
                strokeDasharray="3,3"
                strokeLinecap="round"
              />
            )}

            {/* Interactive Circle markers & hovered data display */}
            {forecastData.map((d, i) => {
              const isForecast = d.predictedDemand > 0;
              const yVal = isForecast ? d.predictedDemand : d.historicalDemand;
              const x = getX(i);
              const y = getY(yVal);

              const isHovered = hoveredIdx === i;

              return (
                <g 
                  key={i}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  {/* Invisible overlay for easy hover */}
                  <rect
                    x={x - 12}
                    y={padding.top}
                    width={24}
                    height={chartHeight - padding.top - padding.bottom}
                    fill="transparent"
                  />

                  {/* Marker Dot */}
                  <circle
                    cx={x}
                    cy={y}
                    r={isHovered ? 5.5 : 3.5}
                    className={`${
                      isForecast 
                        ? 'fill-white stroke-[#B99F72] stroke-[2]' 
                        : 'fill-[#8C8279] stroke-none'
                    }`}
                  />

                  {/* Hover tooltip anchor */}
                  {isHovered && (
                    <g className="z-50">
                      <rect
                        x={x > chartWidth * 0.6 ? x - 135 : x + 10}
                        y={y > chartHeight * 0.5 ? y - 85 : y + 10}
                        width={125}
                        height={75}
                        rx={3}
                        className="fill-[#1A1A1A] stroke-none shadow"
                      />
                      <text
                        x={x > chartWidth * 0.6 ? x - 125 : x + 20}
                        y={y > chartHeight * 0.5 ? y - 68 : y + 27}
                        className="font-mono text-[9px] fill-[#8C8279] font-bold uppercase"
                      >
                        {d.weekLabel}
                      </text>
                      <text
                        x={x > chartWidth * 0.6 ? x - 125 : x + 20}
                        y={y > chartHeight * 0.5 ? y - 50 : y + 45}
                        className="font-serif italic text-[11px] fill-white font-semibold"
                      >
                        {isForecast ? `Forecast: ${d.predictedDemand}` : `Actual: ${d.historicalDemand}`}
                      </text>
                      <text
                        x={x > chartWidth * 0.6 ? x - 125 : x + 20}
                        y={y > chartHeight * 0.5 ? y - 35 : y + 60}
                        className="font-mono text-[8px] fill-emerald-400 font-bold uppercase"
                      >
                        {isForecast ? `95% Range: ${d.lowerConfidence}-${d.upperConfidence}` : "Historical vector"}
                      </text>
                      {isForecast && (
                        <text
                          x={x > chartWidth * 0.6 ? x - 125 : x + 20}
                          y={y > chartHeight * 0.5 ? y - 20 : y + 72}
                          className="font-mono text-[7px] fill-[#8C8279] font-bold uppercase"
                        >
                          Safety Stock: {d.safetyStockRecommend}
                        </text>
                      )}
                    </g>
                  )}
                </g>
              );
            })}

            {/* X Axis Labels */}
            {forecastData.map((d, i) => (
              // Show every 2nd label to prevent clutter
              i % 2 === 0 && (
                <text
                  key={i}
                  x={getX(i)}
                  y={chartHeight - padding.bottom + 16}
                  textAnchor="middle"
                  className="font-mono text-[8px] fill-[#8C8279] font-bold uppercase tracking-wider"
                >
                  {d.weekLabel.replace("Wk ", "")}
                </text>
              )
            ))}

            <text
              x={chartWidth / 2}
              y={chartHeight - 6}
              textAnchor="middle"
              className="font-mono text-[9px] fill-[#8C8279]/60 uppercase tracking-[0.15em] font-semibold"
            >
              Logistical Weeks (Historical versus Projection Series)
            </text>

          </svg>
        </div>

      </div>

      {/* Safety inventory policy recommendations panel */}
      <div className="bg-[#FAF3E7]/40 border border-[#E5E1DA] rounded p-5 flex flex-col md:flex-row gap-6 items-center">
        <div className="bg-white p-3 rounded border border-[#E5E1DA] shrink-0 text-center shadow-xs">
          <Calendar className="w-8 h-8 text-[#B99F72] mx-auto mb-1" />
          <span className="text-[9px] font-bold font-mono text-[#8C8279] block uppercase">Safety Buffer</span>
          <span className="font-serif italic font-bold text-[#1A1A1A] block text-lg">95% Service</span>
        </div>

        <div className="space-y-2 flex-1">
          <h4 className="font-serif italic font-bold text-sm text-[#1A1A1A]">
            Optimized Inventory Placement Guidance
          </h4>
          <p className="text-[#8C8279] text-xs leading-relaxed font-sans">
            Our autoregressive time-series engine recommends a buffer threshold of <strong>{stats.safetyStock} units</strong> for <strong>{selectedProduct}</strong>. This cushion shields Nassau Candy against extreme delay spikes (Value at Risk) simulated by the Monte Carlo stochastic engine. Trigger re-ordering when local inventories dip below <strong>{stats.reorderPoint} units</strong> to protect regional sales volume.
          </p>
        </div>
      </div>

    </div>
  );
}
