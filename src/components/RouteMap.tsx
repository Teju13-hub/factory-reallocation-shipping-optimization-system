/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, Truck, HelpCircle, Activity, Globe, Compass } from 'lucide-react';
import { FACTORIES, REGIONS } from '../data';
import { RouteCluster } from '../types';

interface RouteMapProps {
  routeClusters: RouteCluster[];
  activeProductFactory?: string;
  simulatedFactory?: string;
  selectedRegion?: string;
  onSelectRegion?: (region: string | null) => void;
}

export default function RouteMap({
  routeClusters,
  activeProductFactory,
  simulatedFactory,
  selectedRegion,
  onSelectRegion
}: RouteMapProps) {
  const [hoveredNode, setHoveredNode] = useState<{ name: string; type: 'factory' | 'region'; lat: number; lon: number; details: string } | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Map latitude & longitude to SVG coordinates (800 x 420)
  // US Lon: -125W to -67W (mapped to 40 to 760)
  // US Lat: 49N to 25N (mapped to 40 to 380)
  const getCoords = (lat: number, lon: number) => {
    const x = ((lon - -125) / (-67 - -125)) * 710 + 45;
    const y = ((49 - lat) / (49 - 25)) * 330 + 40;
    return { x, y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipPos({
      x: e.clientX - rect.left + 15,
      y: e.clientY - rect.top + 15
    });
  };

  // Render stylized background grid & state approximations
  const USStateDots = [
    { lat: 45, lon: -122, label: 'WA' },
    { lat: 44, lon: -115, label: 'ID' },
    { lat: 46, lon: -100, label: 'ND' },
    { lat: 44, lon: -90, label: 'WI' },
    { lat: 42, lon: -71, label: 'MA' },
    { lat: 40, lon: -74, label: 'NY' },
    { lat: 37, lon: -122, label: 'CA' },
    { lat: 36, lon: -115, label: 'NV' },
    { lat: 39, lon: -105, label: 'CO' },
    { lat: 38, lon: -97, label: 'KS' },
    { lat: 38, lon: -90, label: 'IL' },
    { lat: 39, lon: -80, label: 'WV' },
    { lat: 34, lon: -112, label: 'AZ' },
    { lat: 31, lon: -100, label: 'TX' },
    { lat: 30, lon: -90, label: 'LA' },
    { lat: 33, lon: -84, label: 'GA' },
    { lat: 28, lon: -81, label: 'FL' },
  ];

  return (
    <div className="relative bg-white border border-[#E5E1DA] p-6 shadow-sm overflow-hidden select-none">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#8C8279] mb-1 block">Logistics Infrastructure</span>
          <h3 className="font-serif italic font-medium text-2xl text-[#1A1A1A] flex items-center gap-2">
            Route Topology Map
          </h3>
          <p className="text-[#8C8279] text-xs font-sans">
            Geographic matrix of physical manufacturing assets, regional consumption hubs, and active distribution lines.
          </p>
        </div>
        <div className="flex gap-4 text-[10px] uppercase tracking-wider font-semibold text-[#8C8279]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B99F72] border border-[#1A1A1A]/10 block"></span>
            <span>Asset Factories</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#1A1A1A] border border-[#B99F72] block"></span>
            <span>Regional Hubs</span>
          </div>
        </div>
      </div>

      <div 
        className="relative bg-[#F9F7F2] border border-[#E5E1DA] rounded overflow-hidden h-[400px] cursor-crosshair"
        onMouseMove={handleMouseMove}
      >
        {/* Fine Editorial Dot Grid Background */}
        <div className="absolute inset-0 bg-[radial-gradient(#D4CFC7_1.2px,transparent_1.2px)] [background-size:16px_16px] opacity-60"></div>

        <svg className="w-full h-full" viewBox="0 0 800 420">
          {/* Subtle approximation of US border context / State markers */}
          <g opacity="0.35">
            {USStateDots.map((state, idx) => {
              const { x, y } = getCoords(state.lat, state.lon);
              return (
                <g key={idx}>
                  <circle cx={x} cy={y} r="1.5" fill="#8C8279" />
                  <text x={x + 4} y={y + 3} className="font-mono text-[9px] fill-[#8C8279] font-medium">{state.label}</text>
                </g>
              );
            })}
          </g>

          {/* Render Shipping Routes (Lanes) */}
          {routeClusters.map((route) => {
            const factoryObj = FACTORIES[route.origin];
            const regionObj = REGIONS[route.destinationRegion];
            if (!factoryObj || !regionObj) return null;

            const start = getCoords(factoryObj.latitude, factoryObj.longitude);
            const end = getCoords(regionObj.latitude, regionObj.longitude);

            // Compute quadratic bezier control point to bow the curves slightly upward/sideways
            const midX = (start.x + end.x) / 2;
            const midY = (start.y + end.y) / 2 - 25; // curvature factor
            const pathD = `M ${start.x} ${start.y} Q ${midX} ${midY} ${end.x} ${end.y}`;

            // Check if this lane is currently active or highlighted
            const isDefaultLane = activeProductFactory === route.origin;
            const isSimulatedLane = simulatedFactory === route.origin;
            const isSelectedRegion = selectedRegion === route.destinationRegion;

            let strokeColor = '#E5E1DA'; // inactive delicate default
            let strokeWidth = 1.0;
            let dotSpeed = 0;
            let dotColor = '#B99F72';

            if (route.status === 'Fast') {
              strokeColor = '#B99F7225';
              dotColor = '#B99F72';
            } else if (route.status === 'Congested' || route.status === 'Slow') {
              strokeColor = '#1A1A1A15';
              dotColor = '#1A1A1A';
            }

            if (isDefaultLane) {
              strokeColor = '#B99F72'; // active default factory
              strokeWidth = 2.0;
              dotSpeed = 30; // active pulsing flow
            }
            if (isSimulatedLane) {
              strokeColor = '#1A1A1A'; // simulated what-if factory (striking charcoal)
              strokeWidth = 2.5;
              dotSpeed = 20;
              dotColor = '#B99F72';
            }

            if (selectedRegion && !isSelectedRegion) {
              strokeColor = '#E5E1DA40'; // dim unselected
              strokeWidth = 0.5;
              dotSpeed = 0;
            }

            return (
              <g key={route.id} className="transition-all duration-300">
                {/* Glow underlayer for active lanes */}
                {(isDefaultLane || isSimulatedLane) && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={isDefaultLane ? '#B99F72' : '#1A1A1A'}
                    strokeWidth={strokeWidth + 1}
                    className="opacity-10 blur-xs"
                  />
                )}

                {/* Primary Shipping Lane Curve */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  className="cursor-pointer"
                  onClick={() => onSelectRegion?.(route.destinationRegion)}
                />

                {/* Animated shipping particle (dash-array flow) */}
                {dotSpeed > 0 && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={dotColor}
                    strokeWidth={strokeWidth + 0.5}
                    strokeDasharray="4, 16"
                    className="animate-[dash_4s_linear_infinite]"
                    style={{
                      strokeDashoffset: -dotSpeed,
                      animationDuration: isDefaultLane ? '3.5s' : '2.5s'
                    }}
                    opacity="0.9"
                  />
                )}
              </g>
            );
          })}

          {/* Render Region Hub Nodes (Squares) */}
          {Object.entries(REGIONS).map(([name, region]) => {
            const { x, y } = getCoords(region.latitude, region.longitude);
            const isSelected = selectedRegion === name;
            
            return (
              <g
                key={name}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer"
                onClick={() => onSelectRegion?.(isSelected ? null : name)}
                onMouseEnter={() =>
                  setHoveredNode({
                    name,
                    type: 'region',
                    lat: region.latitude,
                    lon: region.longitude,
                    details: `Main Hub: ${region.representativeCity}, ${region.state}. Regional logistics delay is weighted at ${region.congestionFactor}x.`
                  })
                }
                onMouseLeave={() => setHoveredNode(null)}
              >
                <motion.rect
                  x="-6"
                  y="-6"
                  width="12"
                  height="12"
                  rx="1"
                  fill={isSelected ? '#1A1A1A' : '#FAF3E7'}
                  stroke={isSelected ? '#B99F72' : '#8C8279'}
                  strokeWidth="1.5"
                  animate={{
                    scale: isSelected ? 1.2 : 1,
                    rotate: isSelected ? 45 : 0
                  }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                />
                <text
                  y="-11"
                  className="font-sans font-semibold text-[9px] uppercase tracking-wider fill-[#1A1A1A]"
                  textAnchor="middle"
                >
                  {name}
                </text>
              </g>
            );
          })}

          {/* Render Factory Nodes (Circles) */}
          {Object.entries(FACTORIES).map(([name, factory]) => {
            const { x, y } = getCoords(factory.latitude, factory.longitude);
            const isDefault = activeProductFactory === name;
            const isSimulated = simulatedFactory === name;
            
            let ringColor = 'stroke-[#8C8279]';
            let fillColor = 'fill-[#FAF3E7]';
            if (isDefault) {
              ringColor = 'stroke-[#1A1A1A]';
              fillColor = 'fill-[#B99F72]';
            } else if (isSimulated) {
              ringColor = 'stroke-[#B99F72]';
              fillColor = 'fill-[#1A1A1A]';
            }

            return (
              <g
                key={name}
                transform={`translate(${x}, ${y})`}
                onMouseEnter={() =>
                  setHoveredNode({
                    name,
                    type: 'factory',
                    lat: factory.latitude,
                    lon: factory.longitude,
                    details: `${name} Factory (Cost factor: ${factory.operatingCostFactor}x). Coordinates: [${factory.latitude.toFixed(4)}, ${factory.longitude.toFixed(4)}]`
                  })
                }
                onMouseLeave={() => setHoveredNode(null)}
              >
                {/* Outer ring pulsing */}
                {(isDefault || isSimulated) && (
                  <circle
                    r="11"
                    fill="none"
                    stroke={isDefault ? '#B99F72' : '#1A1A1A'}
                    strokeWidth="1"
                    className="animate-ping opacity-20"
                  />
                )}

                <circle
                  r="5.5"
                  className={`${fillColor} ${ringColor} transition-all duration-300`}
                  strokeWidth="1.5"
                />
                
                <text
                  y="14"
                  className="font-serif italic text-[10px] font-medium fill-[#1A1A1A]"
                  textAnchor="middle"
                >
                  {name}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Dynamic Canvas Compass Rose */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-[#8C8279] font-mono text-[9px]">
          <Compass className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '60s' }} />
          <span>GEO MERCATOR Topo // NASSAU NET // CONFIDENCE INTERV. 95%</span>
        </div>

        {/* Interactive Tooltip Portal */}
        <AnimatePresence>
          {hoveredNode && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              style={{ position: 'absolute', left: tooltipPos.x, top: tooltipPos.y }}
              className="z-50 pointer-events-none bg-white border border-[#E5E1DA] p-4 rounded shadow-md max-w-xs font-sans text-xs text-[#1A1A1A]"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span className="font-serif italic font-semibold text-sm text-[#1A1A1A]">{hoveredNode.name}</span>
                <span className="text-[9px] bg-[#FAF3E7] text-[#B99F72] border border-[#B99F72]/25 px-1.5 py-0.5 uppercase tracking-wider font-semibold font-mono">
                  {hoveredNode.type}
                </span>
              </div>
              <p className="text-[#8C8279] text-[11px] leading-relaxed mb-1.5">{hoveredNode.details}</p>
              <div className="text-[9px] text-[#8C8279]/60 font-mono">
                COORDS: LAT {hoveredNode.lat.toFixed(4)}° N // LON {Math.abs(hoveredNode.lon).toFixed(4)}° W
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Map Interactive Guidelines */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 bg-[#FAF3E7] p-3 border border-[#E5E1DA] text-xs text-[#1A1A1A]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#B99F72]"></span>
          <span>Brass-solid paths indicate active legacy allocation routes.</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-[#1A1A1A]"></span>
          <span>Dashed lines isolate predicted model-simulated lane reallocation.</span>
        </div>
      </div>
      
      {/* Styles for dashed lines animation */}
      <style>{`
        @keyframes dash {
          to {
            stroke-dashoffset: -100;
          }
        }
      `}</style>
    </div>
  );
}
