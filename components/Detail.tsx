
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ArrowLeft, ChevronDown, Filter, X, Bus, Car, Navigation2, Search, MapPinOff, RefreshCw, MessageSquare } from 'lucide-react';
import { CategoryType, Station } from '../types';
import { Map } from './Map';
import { StationCard } from './StationCard';
import { MOCK_STATIONS } from '../constants';
import { useNavigate } from 'react-router-dom';

interface DetailProps {
  initialCategory?: CategoryType | 'NEAREST';
  onBack: () => void;
}

type NavigationMode = 'TRANSIT' | 'DRIVING';
type LocationStatus = 'GRANTED' | 'DENIED' | 'PROMPT';

const SHEET_STEPS = {
  MIN: 15,
  MID: 55,
  MAX: 90
};

export const Detail: React.FC<DetailProps> = ({ initialCategory, onBack }) => {
  const navigate = useNavigate();
  // --- 1. Filter State ---
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'ALL'>(
    initialCategory === 'NEAREST' ? 'ALL' : initialCategory || 'ALL'
  );
  const [isNearestMode, setIsNearestMode] = useState(initialCategory === 'NEAREST');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('GRANTED');
  
  // --- 2. Interaction State ---
  const [activeStationId, setActiveStationId] = useState<string | undefined>();
  const [sheetHeight, setSheetHeight] = useState(SHEET_STEPS.MID);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartY = useRef<number>(0);
  const startHeight = useRef<number>(0);

  const [navigatingStation, setNavigatingStation] = useState<Station | null>(null);
  const [navMode, setNavMode] = useState<NavigationMode>('TRANSIT');

  // --- 3. Map Sync State ---
  const [visibleBounds, setVisibleBounds] = useState<{ minLat: number, maxLat: number, minLng: number, maxLng: number } | null>(null);

  // --- 4. Data Processing ---
  const mapStations = useMemo(() => {
    let list = [...MOCK_STATIONS];
    if (selectedCategory !== 'ALL') {
      list = list.filter(s => s.category === selectedCategory);
    }
    if (searchQuery) {
        const q = searchQuery.toLowerCase();
        list = list.filter(s => s.name.toLowerCase().includes(q) || s.address.toLowerCase().includes(q));
    }
    list.sort((a, b) => a.distance - b.distance);
    if (isNearestMode && !searchQuery) {
        list = list.slice(0, 10);
    }
    return list;
  }, [selectedCategory, isNearestMode, searchQuery]);

  const listStations = useMemo(() => {
    if (navigatingStation) return [navigatingStation];
    if (!visibleBounds) return mapStations;
    return mapStations.filter(s => {
        return (
            s.lat >= visibleBounds.minLat &&
            s.lat <= visibleBounds.maxLat &&
            s.lng >= visibleBounds.minLng &&
            s.lng <= visibleBounds.maxLng
        );
    });
  }, [mapStations, visibleBounds, navigatingStation]);

  // --- 5. Handlers ---
  const handleStationClick = (id: string) => {
    setActiveStationId(id);
    
    // Logic: When the panel is at MIN (15%) or MAX (90%), snap it back to MID (55%)
    // Use a small epsilon for floating point safety if coming off a drag that snapped
    if (Math.abs(sheetHeight - SHEET_STEPS.MIN) < 1 || Math.abs(sheetHeight - SHEET_STEPS.MAX) < 1) {
        setSheetHeight(SHEET_STEPS.MID);
    }

    if (!navigatingStation) {
        setTimeout(() => {
            const element = document.getElementById(`station-${id}`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    }
  };

  const handleNavigate = (station: Station) => {
    setActiveStationId(station.id);
    setNavigatingStation(station);
    setSheetHeight(45);
  };

  const closeNavigation = () => {
    setNavigatingStation(null);
    setSheetHeight(SHEET_STEPS.MID);
  };

  // Dragging Logic
  const onPointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    dragStartY.current = e.clientY;
    startHeight.current = sheetHeight;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const deltaY = dragStartY.current - e.clientY;
    const deltaHeight = (deltaY / window.innerHeight) * 100;
    const newHeight = Math.max(10, Math.min(95, startHeight.current + deltaHeight));
    setSheetHeight(newHeight);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);
    
    // Snapping logic
    if (sheetHeight > 75) {
      setSheetHeight(SHEET_STEPS.MAX);
    } else if (sheetHeight > 35) {
      setSheetHeight(SHEET_STEPS.MID);
    } else {
      setSheetHeight(SHEET_STEPS.MIN);
    }
  };

  const handleCategoryChange = (cat: CategoryType | 'ALL') => {
      setSelectedCategory(cat);
      setIsNearestMode(false); 
      setIsDropdownOpen(false);
  };

  const clearFilters = () => {
      setSelectedCategory('ALL');
      setIsNearestMode(false);
      setSearchQuery('');
  };

  const activeFilterCount = (selectedCategory !== 'ALL' ? 1 : 0) + (isNearestMode ? 1 : 0) + (searchQuery ? 1 : 0);

  return (
    <div className="flex flex-col h-full bg-gray-100 relative overflow-hidden">
      
      {/* 1. MAP LAYER */}
      <div className="absolute inset-0 z-0">
         <Map 
            stations={mapStations} 
            activeStationId={activeStationId} 
            onStationClick={handleStationClick}
            destination={navigatingStation}
            showRoute={!!navigatingStation}
            onBoundsChange={setVisibleBounds}
            bottomOffset={sheetHeight}
         />
      </div>

      {/* 2. TOP NAVBAR & FILTERS */}
      <div className="absolute top-0 left-0 right-0 z-30 flex flex-col pointer-events-none">
         <div className="absolute inset-0 bg-gradient-to-b from-white/95 via-white/80 to-transparent h-48 -z-10"></div>
         <div className="px-3 py-3 pt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 pointer-events-auto">
                <button onClick={onBack} className="w-10 h-10 flex items-center justify-center bg-white/95 backdrop-blur shadow-sm rounded-full text-gray-600 border border-gray-100 active:scale-95 transition-all">
                    <ArrowLeft size={20} />
                </button>
                <div className="flex-1 bg-white/95 backdrop-blur shadow-sm rounded-full h-10 flex items-center px-3 border border-gray-100 group focus-within:ring-2 focus-within:ring-gov-500 transition-all">
                    <Search size={16} className="text-gray-400 flex-shrink-0" />
                    <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="搜索阵地名称、地址..."
                        className="w-full bg-transparent border-none focus:outline-none text-sm px-2 text-gray-800 placeholder-gray-400"
                    />
                    {searchQuery && (
                        <button onClick={() => setSearchQuery('')} className="p-1 rounded-full hover:bg-gray-100 text-gray-400">
                            <X size={14} />
                        </button>
                    )}
                </div>
                <button 
                  onClick={() => navigate('/ai-mediator')}
                  className="w-10 h-10 flex items-center justify-center bg-gov-600 shadow-lg rounded-full text-white active:scale-95 transition-all border border-gov-500"
                  title="AI 调解员"
                >
                    <MessageSquare size={20} />
                </button>
            </div>

            {activeFilterCount > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pointer-events-auto pl-1 pr-4">
                     <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider flex-shrink-0">筛选:</span>
                     {selectedCategory !== 'ALL' && (
                         <button onClick={() => setSelectedCategory('ALL')} className="flex items-center bg-gov-50 text-gov-700 border border-gov-100 px-2 py-1 rounded-lg text-xs whitespace-nowrap">
                             {selectedCategory} <X size={10} className="ml-1" />
                         </button>
                     )}
                     {isNearestMode && (
                         <button onClick={() => setIsNearestMode(false)} className="flex items-center bg-amber-50 text-amber-700 border border-amber-100 px-2 py-1 rounded-lg text-xs whitespace-nowrap">
                             离我最近 <X size={10} className="ml-1" />
                         </button>
                     )}
                     {searchQuery && (
                         <span className="flex items-center bg-gray-50 text-gray-600 border border-gray-200 px-2 py-1 rounded-lg text-xs whitespace-nowrap">
                             "{searchQuery}"
                         </span>
                     )}
                     <button onClick={clearFilters} className="text-xs text-gray-400 underline decoration-gray-300 ml-auto whitespace-nowrap pl-2">
                         清空
                     </button>
                </div>
            )}
            
            {activeFilterCount === 0 && (
                <div className="pointer-events-auto self-start">
                    <div className="relative">
                        <button 
                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                            className="bg-white/90 backdrop-blur shadow-sm border border-gray-200 rounded-full px-3 py-1.5 flex items-center gap-1 text-xs font-medium text-gray-700"
                        >
                            <span>全部阵地</span>
                            <ChevronDown size={12} />
                        </button>
                         {isDropdownOpen && (
                            <>
                            <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)}></div>
                            <div className="absolute top-full left-0 mt-2 w-48 bg-white rounded-xl shadow-xl z-50 py-1 max-h-[40vh] overflow-y-auto ring-1 ring-black/5">
                                <button onClick={() => handleCategoryChange('ALL')} className="w-full text-left px-4 py-2 text-xs hover:bg-gray-50 text-gray-700">全部</button>
                                {Object.values(CategoryType).map(cat => (
                                    <button key={cat} onClick={() => handleCategoryChange(cat)} className="w-full text-left px-4 py-2 text-xs hover:bg-gray-50 text-gray-700">{cat}</button>
                                ))}
                            </div>
                            </>
                        )}
                    </div>
                </div>
            )}
         </div>
      </div>

      {/* 3. BOTTOM SHEET */}
      <div 
        className={`absolute bottom-0 left-0 right-0 z-20 bg-white shadow-[0_-5px_25px_rgba(0,0,0,0.15)] rounded-t-[2.5rem] flex flex-col ${!isDragging ? 'transition-[height] duration-300' : ''} ease-out border-t border-gray-100`}
        style={{ height: `${sheetHeight}%` }}
      >
        <div 
            className="w-full flex justify-center py-4 cursor-ns-resize touch-none hover:bg-gray-50 rounded-t-[2.5rem] transition-colors"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
        >
            <div className="w-16 h-1.5 bg-gray-200 rounded-full"></div>
        </div>

        <div className="flex-1 overflow-hidden relative bg-gray-50/50">
            {!navigatingStation && (
                <div className="h-full overflow-y-auto px-4 pb-8 no-scrollbar">
                    <div className="mb-3 px-1 text-xs text-gray-500 flex justify-between items-center">
                        <span className="font-medium">共有 {listStations.length} 个阵地可用</span>
                        {locationStatus === 'DENIED' && (
                             <div className="flex items-center gap-1 text-orange-600 bg-orange-50 px-2 py-0.5 rounded-md">
                                 <MapPinOff size={10} />
                                 <span>定位未授权</span>
                             </div>
                        )}
                    </div>

                    {locationStatus === 'DENIED' && listStations.length === 0 && (
                         <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 text-center mb-4">
                             <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3 text-orange-600">
                                 <MapPinOff size={24} />
                             </div>
                             <h3 className="text-gray-900 font-bold mb-1">无法获取您的位置</h3>
                             <p className="text-gray-500 text-xs mb-4">请允许访问位置信息以查找附近阵地。</p>
                             <button className="bg-gray-900 text-white px-4 py-2 rounded-full text-xs font-bold flex items-center justify-center gap-2 mx-auto active:scale-95 transition-transform">
                                 <RefreshCw size={12} /> 重试定位
                             </button>
                         </div>
                    )}

                    {listStations.map(station => (
                        <StationCard 
                            key={station.id} 
                            id={`station-${station.id}`}
                            station={station} 
                            onClick={() => handleStationClick(station.id)}
                            onNavigate={() => handleNavigate(station)}
                            className={`${activeStationId === station.id ? 'ring-2 ring-gov-500 ring-offset-2' : ''} transition-shadow`}
                        />
                    ))}
                    
                    {listStations.length === 0 && locationStatus !== 'DENIED' && (
                        <div className="flex flex-col items-center justify-center py-12 text-gray-400 space-y-4">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                                <Filter size={24} className="opacity-50" />
                            </div>
                            <div className="text-center">
                                <p className="text-sm font-medium text-gray-600">没有找到符合条件的阵地</p>
                            </div>
                            <button 
                                onClick={clearFilters}
                                className="text-gov-600 text-xs font-bold border border-gov-200 bg-white px-4 py-2 rounded-full hover:bg-gov-50 transition-colors"
                            >
                                清空筛选条件
                            </button>
                        </div>
                    )}
                </div>
            )}

            {navigatingStation && (
                <div className="absolute inset-0 bg-white flex flex-col animate-in slide-in-from-bottom duration-300">
                    <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center bg-white shadow-sm flex-shrink-0">
                        <div>
                            <h3 className="font-bold text-gray-900 text-lg">前往: {navigatingStation.name}</h3>
                            <p className="text-xs text-gray-500 mt-0.5">全程 {navigatingStation.distance + 2.5} 公里</p>
                        </div>
                        <button onClick={closeNavigation} className="p-2 bg-gray-50 rounded-full hover:bg-gray-100 transition-colors">
                            <X size={20} className="text-gray-600" />
                        </button>
                    </div>
                    <div className="flex px-4 pt-4 pb-2 bg-white gap-3 flex-shrink-0">
                        <button 
                            onClick={() => setNavMode('TRANSIT')}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${navMode === 'TRANSIT' ? 'bg-gov-900 text-white shadow-lg shadow-blue-900/20' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
                        >
                            <Bus size={16} /> 公交规划
                        </button>
                        <button 
                            onClick={() => setNavMode('DRIVING')}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${navMode === 'DRIVING' ? 'bg-gov-900 text-white shadow-lg shadow-blue-900/20' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
                        >
                            <Car size={16} /> 驾车规划
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 bg-gray-50/50 space-y-3">
                         {navMode === 'TRANSIT' ? (
                                <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden group hover:border-gov-200 transition-colors cursor-pointer">
                                    <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-green-500"></div>
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex gap-2 items-center">
                                            <span className="bg-green-100 text-green-700 text-[10px] px-2 py-0.5 rounded-md font-bold">推荐</span>
                                            <span className="text-base font-bold text-gray-900">45分钟</span>
                                        </div>
                                        <span className="text-xs text-gray-500 font-medium">¥4.0</span>
                                    </div>
                                    <div className="flex items-center text-sm text-gray-700 font-medium mb-2">
                                        <Bus size={14} className="mr-1.5 text-green-600" /> 118路 
                                        <span className="mx-2 text-gray-300 text-xs">●</span> 
                                        <Bus size={14} className="mr-1.5 text-blue-600" /> 地铁1号线
                                    </div>
                                    <div className="text-xs text-gray-400 flex gap-4">
                                        <span>步行 850米</span>
                                        <span>换乘 1次</span>
                                    </div>
                                </div>
                        ) : (
                                <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden group hover:border-gov-200 transition-colors cursor-pointer">
                                    <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-500"></div>
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex gap-2 items-center">
                                            <span className="bg-blue-100 text-blue-700 text-[10px] px-2 py-0.5 rounded-md font-bold">最快</span>
                                            <span className="text-base font-bold text-gray-900">18分钟</span>
                                        </div>
                                        <span className="text-xs text-gray-500 font-medium">5.2公里</span>
                                    </div>
                                    <div className="text-xs text-gray-600 mb-2 bg-gray-50 p-2 rounded-lg">
                                        途经：天府大道 <span className="text-gray-300 mx-1">→</span> 平安大道
                                    </div>
                                    <div className="text-[10px] text-green-600 flex items-center gap-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                                        路况畅通
                                    </div>
                                </div>
                        )}
                    </div>
                    <div className="p-4 bg-white border-t border-gray-100 pb-8">
                        <button className="w-full bg-gradient-to-r from-gov-800 to-gov-600 text-white py-3.5 rounded-2xl font-bold text-base shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2">
                            <Navigation2 size={18} className="fill-white/20" /> 开始导航
                        </button>
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
