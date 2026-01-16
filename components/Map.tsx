import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { Station, CategoryType } from '../types';
import { Layers, Crosshair, Plus, Minus, Info } from 'lucide-react';

interface MapProps {
  stations: Station[];
  activeStationId?: string;
  onStationClick: (id: string) => void;
  destination?: Station | null;
  showRoute?: boolean;
  onBoundsChange?: (bounds: { minLat: number, maxLat: number, minLng: number, maxLng: number }) => void;
  bottomOffset?: number; 
}

const getCategoryColorHex = (category: CategoryType) => {
  const mapping: Record<CategoryType, string> = {
    [CategoryType.Center]: '#3b82f6', // blue-500
    [CategoryType.MediationRoom]: '#22c55e', // green-500
    [CategoryType.LawFirm]: '#6366f1', // indigo-500
    [CategoryType.MediationCommittee]: '#f97316', // orange-500
    [CategoryType.JusticeBureau]: '#ef4444', // red-500
    [CategoryType.JudicialInstitute]: '#14b8a6', // teal-500
    [CategoryType.Court]: '#a855f7', // purple-500
    [CategoryType.Tribunal]: '#ec4899', // pink-500
    [CategoryType.PublicSecurity]: '#0284c7', // sky-600
    [CategoryType.PoliceStation]: '#0891b2', // cyan-600
    [CategoryType.PoliceOffice]: '#2563eb', // blue-600
    [CategoryType.MediationAssoc]: '#f43f5e', // rose-500
  };
  return mapping[category] || '#3b82f6';
};

// Simplified clustering interface
interface Cluster {
    id: string;
    lat: number;
    lng: number;
    count: number;
    stationId?: string; // If count is 1
    category?: CategoryType; // If count is 1
}

export const Map: React.FC<MapProps> = ({ 
  stations, 
  activeStationId, 
  onStationClick,
  destination,
  showRoute,
  onBoundsChange,
  bottomOffset = 0
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Transform State
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  
  const dragStart = useRef({ x: 0, y: 0 });
  const updateTimeoutRef = useRef<number | null>(null);

  // Mock User Location
  const userLocation = { lat: 30.6586, lng: 104.0648 };

  // 1. Calculate World Bounds
  const bounds = useMemo(() => {
    const points = [...stations, { ...userLocation, id: 'user', category: 'user' }];
    
    let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    points.forEach(s => {
      // @ts-ignore
      if (s.lat < minLat) minLat = s.lat;
      // @ts-ignore
      if (s.lat > maxLat) maxLat = s.lat;
      // @ts-ignore
      if (s.lng < minLng) minLng = s.lng;
      // @ts-ignore
      if (s.lng > maxLng) maxLng = s.lng;
    });
    
    // Add padding
    const latBuffer = (maxLat - minLat) * 0.1 || 0.01;
    const lngBuffer = (maxLng - minLng) * 0.1 || 0.01;
    
    minLat -= latBuffer;
    maxLat += latBuffer;
    minLng -= lngBuffer;
    maxLng += lngBuffer;

    const latSpan = maxLat - minLat;
    const lngSpan = maxLng - minLng;
    const maxSpan = Math.max(latSpan, lngSpan);

    const latCenter = (minLat + maxLat) / 2;
    const lngCenter = (minLng + maxLng) / 2;

    return {
      minLat: latCenter - maxSpan / 2,
      maxLat: latCenter + maxSpan / 2,
      minLng: lngCenter - maxSpan / 2,
      maxLng: lngCenter + maxSpan / 2,
      span: maxSpan
    };
  }, [stations.length]); 

  // Helpers
  const getPosition = (lat: number, lng: number) => {
    const x = ((lng - bounds.minLng) / bounds.span) * 100;
    const y = (1 - ((lat - bounds.minLat) / bounds.span)) * 100;
    return { x, y };
  };

  const getLatLngFromPercent = (x: number, y: number) => {
      const lng = (x / 100) * bounds.span + bounds.minLng;
      const lat = bounds.minLat + (1 - (y / 100)) * bounds.span;
      return { lat, lng };
  };

  // 2. Clustering Logic
  const clusters = useMemo(() => {
      // Simple greedy clustering
      // Threshold in map units (0-100 scale). Smaller = more sensitive.
      // We adjust threshold by zoom level (k).
      const threshold = 5 / Math.sqrt(transform.k); 
      
      const result: Cluster[] = [];
      const processed = new Set<string>();

      stations.forEach(current => {
          if (processed.has(current.id)) return;

          const currentPos = getPosition(current.lat, current.lng);
          const clusterGroup = [current];
          processed.add(current.id);

          stations.forEach(other => {
              if (current.id === other.id || processed.has(other.id)) return;
              const otherPos = getPosition(other.lat, other.lng);
              
              // Euclidean distance in map percentage
              const dist = Math.sqrt(
                  Math.pow(currentPos.x - otherPos.x, 2) + 
                  Math.pow(currentPos.y - otherPos.y, 2)
              );

              if (dist < threshold) {
                  clusterGroup.push(other);
                  processed.add(other.id);
              }
          });

          if (clusterGroup.length > 1) {
              // Calculate average position
              const avgLat = clusterGroup.reduce((sum, s) => sum + s.lat, 0) / clusterGroup.length;
              const avgLng = clusterGroup.reduce((sum, s) => sum + s.lng, 0) / clusterGroup.length;
              result.push({
                  id: `cluster-${current.id}`,
                  lat: avgLat,
                  lng: avgLng,
                  count: clusterGroup.length
              });
          } else {
              result.push({
                  id: current.id,
                  lat: current.lat,
                  lng: current.lng,
                  count: 1,
                  stationId: current.id,
                  category: current.category
              });
          }
      });
      return result;

  }, [stations, transform.k, bounds]);

  // 3. Center map on active station
  useEffect(() => {
      if (activeStationId) {
          const station = stations.find(s => s.id === activeStationId);
          if (station) {
              const pos = getPosition(station.lat, station.lng);
              const topPadding = 12;
              const visibleBottom = 100 - bottomOffset; 
              const targetCenterY = topPadding + (visibleBottom - topPadding) / 2;
              const targetK = transform.k;

              setTransform({
                  k: targetK,
                  x: 50 - pos.x * targetK,
                  y: targetCenterY - pos.y * targetK
              });
          }
      }
  }, [activeStationId, bottomOffset]);

  // 4. Report Visible Bounds
  const reportVisibleBounds = useCallback(() => {
      if (!onBoundsChange) return;
      const minX = (0 - transform.x) / transform.k;
      const minY = (0 - transform.y) / transform.k;
      const maxX = (100 - transform.x) / transform.k;
      const maxY = (100 - transform.y) / transform.k;
      const p1 = getLatLngFromPercent(minX, maxY);
      const p2 = getLatLngFromPercent(maxX, minY);

      onBoundsChange({
          minLat: Math.min(p1.lat, p2.lat),
          maxLat: Math.max(p1.lat, p2.lat),
          minLng: Math.min(p1.lng, p2.lng),
          maxLng: Math.max(p1.lng, p2.lng)
      });
  }, [transform, bounds, onBoundsChange]);

  useEffect(() => {
      if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current);
      updateTimeoutRef.current = window.setTimeout(reportVisibleBounds, 200);
      return () => { if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current); };
  }, [reportVisibleBounds]);


  // --- Pan/Zoom Logic ---
  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    const scaleFactor = 1.1;
    const newK = e.deltaY < 0 
        ? Math.min(transform.k * scaleFactor, 30) 
        : Math.max(transform.k / scaleFactor, 0.5);
    
    setTransform(prev => ({ 
        ...prev, 
        k: newK,
        x: 50 - (50 - prev.x) * (newK / prev.k),
        y: 50 - (50 - prev.y) * (newK / prev.k)
    }));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    e.preventDefault();
    const dxPx = e.clientX - dragStart.current.x;
    const dyPx = e.clientY - dragStart.current.y;
    const ratio = 100 / containerRef.current.clientWidth;
    setTransform(prev => ({ ...prev, x: prev.x + dxPx * ratio, y: prev.y + dyPx * ratio }));
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => setIsDragging(false);

  const zoomIn = () => setTransform(p => {
     const newK = Math.min(p.k * 1.5, 30);
     return { ...p, k: newK, x: 50 - (50 - p.x) * (newK / p.k), y: 50 - (50 - p.y) * (newK / p.k) };
  });

  const zoomOut = () => setTransform(p => {
     const newK = Math.max(p.k / 1.5, 0.5);
     return { ...p, k: newK, x: 50 - (50 - p.x) * (newK / p.k), y: 50 - (50 - p.y) * (newK / p.k) };
  });

  const handleRecenter = () => {
    const userPos = getPosition(userLocation.lat, userLocation.lng);
    const topPadding = 12;
    const visibleBottom = 100 - bottomOffset; 
    const targetCenterY = topPadding + (visibleBottom - topPadding) / 2;
    
    setTransform(prev => ({
        k: Math.max(prev.k, 4), // Ensure at least zoom level 4
        x: 50 - userPos.x * Math.max(prev.k, 4),
        y: targetCenterY - userPos.y * Math.max(prev.k, 4)
    }));
  };

  const handleClusterClick = (cluster: Cluster) => {
      // Zoom in to cluster
      const pos = getPosition(cluster.lat, cluster.lng);
      const targetK = Math.min(transform.k * 2, 30);
      const topPadding = 12;
      const visibleBottom = 100 - bottomOffset; 
      const targetCenterY = topPadding + (visibleBottom - topPadding) / 2;

      setTransform({
          k: targetK,
          x: 50 - pos.x * targetK,
          y: targetCenterY - pos.y * targetK
      });
  };

  // --- Render Prep ---
  const routePath = useMemo(() => {
    if (!showRoute || !destination) return '';
    const start = getPosition(userLocation.lat, userLocation.lng);
    const end = getPosition(destination.lat, destination.lng);
    const midX = (start.x + end.x) / 2;
    const midY = (start.y + end.y) / 2;
    return `M ${start.x} ${start.y} Q ${midX + 2} ${midY - 2} ${end.x} ${end.y}`;
  }, [showRoute, destination, bounds]);

  const getMarkerRadius = (active: boolean) => {
      const base = active ? 2.0 : 1.2;
      return base / Math.pow(transform.k, 0.7);
  };

  const userPos = getPosition(userLocation.lat, userLocation.lng);

  return (
    <div 
      ref={containerRef}
      className="w-full h-full bg-[#f0f2f5] relative overflow-hidden cursor-grab active:cursor-grabbing select-none"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <svg 
        className="w-full h-full absolute inset-0 pointer-events-none" 
        viewBox="0 0 100 100" 
        preserveAspectRatio="xMidYMid slice" 
      >
        <g 
            transform={`translate(${transform.x}, ${transform.y}) scale(${transform.k})`} 
            style={{ 
                transition: isDragging ? 'none' : 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)',
                willChange: 'transform'
            }}
        >
            {/* 0. Map Layers (Simulated Vector Map) */}
            
            {/* District Boundaries (visible at low zoom) */}
            <path d="M -20 -20 L 120 -20 L 120 120 L -20 120 Z" fill="#e5e7eb" /> {/* Base Land */}
            <path d="M 0 30 Q 50 10 100 40" fill="none" stroke="#d1d5db" strokeWidth="0.5" strokeDasharray="2 1" />
            <path d="M 10 0 Q 30 50 20 100" fill="none" stroke="#d1d5db" strokeWidth="0.5" strokeDasharray="2 1" />

            {/* River */}
            <path d="M -10 45 C 20 40, 40 60, 60 55 S 90 30, 110 35" fill="none" stroke="#bfdbfe" strokeWidth="3" strokeLinecap="round" />
            
            {/* Main Roads */}
            <path d="M 50 -10 L 50 110" fill="none" stroke="white" strokeWidth="1.2" />
            <path d="M -10 50 L 110 50" fill="none" stroke="white" strokeWidth="1.2" />
            <circle cx="50" cy="50" r="30" fill="none" stroke="white" strokeWidth="0.8" />
            
            {/* Labels (Simulated) */}
            {transform.k < 10 && (
                <>
                    <text x="20" y="20" fontSize="2" fill="#9ca3af" fontWeight="bold">锦江区</text>
                    <text x="80" y="80" fontSize="2" fill="#9ca3af" fontWeight="bold">高新区</text>
                </>
            )}

            {/* 1. Route Layer */}
            {showRoute && destination && (
                <>
                    <path 
                        d={routePath} 
                        fill="none" 
                        stroke="white" 
                        strokeWidth={1.2 / transform.k}
                        strokeLinecap="round"
                    />
                    <path 
                        d={routePath} 
                        fill="none" 
                        stroke="#2563eb" 
                        strokeWidth={0.6 / transform.k} 
                        strokeDasharray={`${1 / transform.k} ${0.5 / transform.k}`}
                        strokeLinecap="round"
                        className="animate-[dash_1s_linear_infinite]"
                    />
                     <style>{`@keyframes dash { to { stroke-dashoffset: -${3 / transform.k}; } }`}</style>
                </>
            )}

            {/* 2. User Location Marker */}
            <g transform={`translate(${userPos.x}, ${userPos.y})`}>
                <circle r={getMarkerRadius(true) * 1.5} fill="#3b82f6" fillOpacity="0.2" className="animate-ping" style={{ transformOrigin: 'center', transformBox: 'fill-box' }} />
                <circle r={getMarkerRadius(true) * 0.6} fill="#3b82f6" stroke="white" strokeWidth={0.2 / transform.k} className="shadow-sm" />
                {transform.k > 2 && (
                    <foreignObject x={-10} y={getMarkerRadius(true)} width="20" height="4" overflow="visible">
                        <div className="flex justify-center">
                            <span className="text-[1px] bg-blue-600 text-white px-1 rounded-sm shadow-sm scale-[0.2] origin-top">我的位置</span>
                        </div>
                    </foreignObject>
                )}
            </g>

            {/* 3. Clusters & Stations */}
            {clusters.map(cluster => {
                const pos = getPosition(cluster.lat, cluster.lng);
                const radius = getMarkerRadius(cluster.stationId === activeStationId);

                // Cluster Node
                if (cluster.count > 1) {
                    return (
                        <g 
                            key={cluster.id} 
                            onClick={(e) => { e.stopPropagation(); handleClusterClick(cluster); }}
                            className="cursor-pointer pointer-events-auto"
                        >
                            <circle cx={pos.x} cy={pos.y} r={radius * 1.5} fill="#f59e0b" stroke="white" strokeWidth={0.2 / transform.k} className="drop-shadow-sm hover:fill-amber-600 transition-colors" />
                            <text 
                                x={pos.x} 
                                y={pos.y} 
                                dy={radius * 0.5} 
                                textAnchor="middle" 
                                fontSize={radius * 1.2} 
                                fill="white" 
                                fontWeight="bold"
                            >
                                {cluster.count}
                            </text>
                        </g>
                    );
                }

                // Single Station Node
                const isActive = cluster.stationId === activeStationId;
                const isDestination = cluster.stationId === destination?.id;
                const colorHex = getCategoryColorHex(cluster.category!);
                const opacity = showRoute && !isDestination && !isActive ? 0.3 : 1;

                if (isActive) return null; // Render active last

                return (
                    <g 
                        key={cluster.id} 
                        className="cursor-pointer pointer-events-auto transition-opacity duration-300"
                        style={{ opacity }}
                        onMouseDown={(e) => { e.stopPropagation(); onStationClick(cluster.stationId!); }}
                    >
                        <circle cx={pos.x} cy={pos.y} r={radius} fill="white" className="drop-shadow-sm" />
                        <circle cx={pos.x} cy={pos.y} r={radius * 0.7} fill={colorHex} />
                    </g>
                );
            })}

            {/* 4. Active Station (Top) */}
            {stations.filter(s => s.id === activeStationId).map(station => {
                 const pos = getPosition(station.lat, station.lng);
                 const colorHex = getCategoryColorHex(station.category);
                 const radius = getMarkerRadius(true);

                 return (
                    <g 
                        key={`active-${station.id}`} 
                        className="cursor-pointer pointer-events-auto"
                        onMouseDown={(e) => { e.stopPropagation(); onStationClick(station.id); }}
                    >
                        <g transform={`translate(${pos.x}, ${pos.y})`}>
                            <circle r={radius * 3} fill={colorHex} className="animate-ping opacity-20" style={{ transformOrigin: 'center', transformBox: 'fill-box' }}/>
                             <circle r={radius * 1.2} fill="white" className="drop-shadow-md" />
                             <circle r={radius * 0.9} fill={colorHex} />
                             <circle r={radius * 0.3} fill="white" />
                        </g>
                    </g>
                 );
            })}
        </g>
      </svg>
      
      {/* Map Controls */}
      <div className="absolute top-28 right-4 flex flex-col gap-3 pointer-events-auto z-10">
        <button onClick={handleRecenter} className="bg-white/90 backdrop-blur w-9 h-9 rounded-xl shadow-lg flex items-center justify-center text-gray-700 hover:text-gov-600 active:bg-white border border-white/50 transition-all" title="回到我的位置">
           <Crosshair size={20} />
        </button>
        <div className="flex flex-col gap-0 bg-white/90 backdrop-blur rounded-xl shadow-lg border border-white/50 overflow-hidden">
            <button onClick={zoomIn} className="w-9 h-9 flex items-center justify-center text-gray-700 hover:text-gov-600 active:bg-gray-50 transition-all border-b border-gray-100">
                <Plus size={20} />
            </button>
            <button onClick={zoomOut} className="w-9 h-9 flex items-center justify-center text-gray-700 hover:text-gov-600 active:bg-gray-50 transition-all">
                <Minus size={20} />
            </button>
        </div>
      </div>

      {/* Legend Toggle */}
      <div className="absolute bottom-6 right-4 pointer-events-auto z-10 flex flex-col items-end gap-2">
        {showLegend && (
            <div className="bg-white/95 backdrop-blur p-3 rounded-2xl shadow-xl border border-white/50 animate-in slide-in-from-right-10 duration-200 w-32">
                <h4 className="text-[10px] font-bold text-gray-400 uppercase mb-2 tracking-wider">图例说明</h4>
                <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar">
                    {Object.values(CategoryType).map(cat => (
                        <div key={cat} className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: getCategoryColorHex(cat) }}></div>
                            <span className="text-[10px] text-gray-700 truncate">{cat}</span>
                        </div>
                    ))}
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100">
                        <div className="w-2.5 h-2.5 rounded-full bg-amber-500 text-[6px] text-white flex items-center justify-center font-bold">N</div>
                        <span className="text-[10px] text-gray-700">聚合点</span>
                    </div>
                </div>
            </div>
        )}
        <button 
            onClick={() => setShowLegend(!showLegend)} 
            className={`w-9 h-9 rounded-full shadow-lg flex items-center justify-center transition-all border border-white/20 ${showLegend ? 'bg-gov-600 text-white' : 'bg-white/90 text-gray-600'}`}
        >
            <Layers size={18} />
        </button>
      </div>
    </div>
  );
};