import React from 'react';
import { Station } from '../types';
import { MapPin, User, Navigation2, PhoneCall, Clock } from 'lucide-react';

interface StationCardProps {
  station: Station;
  id?: string;
  className?: string;
  onClick?: () => void;
  onNavigate?: () => void;
}

export const StationCard: React.FC<StationCardProps> = ({ station, id, className = '', onClick, onNavigate }) => {
  return (
    <div 
        id={id} 
        onClick={onClick}
        className={`bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex gap-4 cursor-pointer active:bg-gray-50 transition-all duration-300 mb-2 mx-1 ${className}`}
    >
      {/* Image Section */}
      <div className="w-24 h-24 flex-shrink-0 bg-gray-200 rounded-lg overflow-hidden shadow-inner relative">
        <img 
          src={station.image} 
          alt={station.name} 
          className="w-full h-full object-cover"
        />
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-1">
            <span className="text-[10px] text-white font-mono pl-1">{station.distance}km</span>
        </div>
      </div>

      {/* Content Section */}
      <div className="flex-1 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex justify-between items-start">
            <h3 className="text-base font-bold text-gray-900 truncate pr-2">{station.name}</h3>
            <span className="text-[10px] bg-gov-50 text-gov-800 px-1.5 py-0.5 rounded border border-gov-100 flex-shrink-0 h-fit">
              {station.category}
            </span>
          </div>
          
          <div className="mt-1 flex items-center text-xs text-gray-500">
            <MapPin size={12} className="mr-1 flex-shrink-0" />
            <span className="truncate">{station.address}</span>
          </div>

          <div className="mt-1 flex items-center text-xs text-gray-400">
            <Clock size={12} className="mr-1 flex-shrink-0" />
            <span className="truncate">{station.openHours}</span>
          </div>
        </div>

        <div className="mt-2 flex flex-col gap-2">
          {/* Contact Line */}
          <div className="flex items-center justify-between bg-gray-50 p-1.5 rounded-lg">
             <div className="flex items-center text-xs text-gray-600">
                <User size={12} className="mr-1 text-gray-400" />
                <span className="mr-2">{station.contactName}</span>
             </div>
             
             {/* Dial Button */}
             <a 
                href={`tel:${station.phone}`}
                onClick={(e) => e.stopPropagation()}
                className="w-6 h-6 flex items-center justify-center bg-green-100 text-green-600 rounded-full hover:bg-green-200 active:scale-90 transition-transform"
             >
                <PhoneCall size={12} className="fill-current" />
             </a>
          </div>
          
          {/* Action */}
          <div className="flex items-center justify-end pt-1">
             <button 
                onClick={(e) => {
                    e.stopPropagation(); // Prevent triggering card click
                    onNavigate?.();
                }}
                className="bg-gov-900 text-white text-xs px-3 py-1.5 rounded-full flex items-center active:scale-95 transition-transform shadow-gov-900/20 shadow-md hover:bg-gov-800"
             >
                <Navigation2 size={12} className="mr-1" />
                导航前往
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};