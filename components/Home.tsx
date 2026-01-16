
import React from 'react';
import { Navigation, ArrowLeft, MessageSquare, Sparkles } from 'lucide-react';
import { CategoryType } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { useNavigate } from 'react-router-dom';

interface HomeProps {
  onCategorySelect: (category: CategoryType) => void;
  onNearestSelect: () => void;
}

export const Home: React.FC<HomeProps> = ({ onCategorySelect, onNearestSelect }) => {
  const navigate = useNavigate();
  const categories = Object.values(CategoryType);

  const handleBack = () => {
      try {
        window.history.back();
      } catch (e) {}
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <header className="bg-gov-50 text-gov-900 px-6 py-6 pb-6 relative overflow-hidden flex justify-between items-start border-b border-gray-100">
        <div className="relative z-10">
             <button 
                onClick={handleBack}
                className="flex items-center gap-2 group opacity-90 hover:opacity-100 transition-opacity"
             >
                 <div className="p-1.5 bg-white/50 rounded-lg group-active:bg-white border border-gov-100">
                    <ArrowLeft size={20} className="text-gov-900" />
                 </div>
                 <div>
                    <h1 className="text-2xl font-bold tracking-tight leading-none text-gov-900">找阵地</h1>
                 </div>
             </button>
        </div>
        
        <div className="relative z-10 mt-1">
             <button 
                onClick={onNearestSelect}
                className="bg-white hover:bg-white/80 border border-gov-200 text-gov-700 px-3 py-1.5 rounded-full text-xs font-bold flex items-center transition-colors shadow-sm"
            >
                <Navigation size={14} className="mr-1.5 text-gov-600" />
                离我最近
            </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-4 py-6 overflow-y-auto no-scrollbar relative z-20 bg-white">
        {/* AI Portal Banner */}
        <section className="mb-8">
            <button 
                onClick={() => navigate('/ai-mediator')}
                className="w-full bg-gradient-to-br from-gov-800 via-gov-700 to-blue-800 rounded-2xl p-4 text-white flex items-center justify-between shadow-xl shadow-gov-900/20 active:scale-[0.98] transition-transform relative overflow-hidden group"
            >
                <div className="relative z-10 flex flex-col items-start">
                    <div className="flex items-center gap-2 mb-1">
                        <Sparkles size={16} className="text-blue-300" />
                        <span className="text-xs font-bold text-blue-200 uppercase tracking-widest">智能助手</span>
                    </div>
                    <h3 className="text-xl font-bold mb-1">AI 智慧调解员</h3>
                    <p className="text-xs text-blue-100/80">对话化解矛盾，法律咨询不求人</p>
                </div>
                <div className="relative z-10 bg-white/10 p-3 rounded-full group-hover:bg-white/20 transition-colors">
                    <MessageSquare size={24} className="text-white" />
                </div>
                {/* Decorative background circle */}
                <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
            </button>
        </section>

        <div className="min-h-[500px]">
            <h2 className="text-gray-900 font-bold mb-5 flex items-center text-lg">
                <span className="w-1 h-5 bg-gov-600 rounded-full mr-3"></span>
                阵地分类
            </h2>
            
            <div className="grid grid-cols-2 gap-3">
            {categories.map((category) => (
                <button 
                key={category} 
                onClick={() => onCategorySelect(category)}
                className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 shadow-sm bg-white hover:border-gov-200 hover:shadow-md transition-all active:scale-[0.98] text-left group"
                >
                <div className="flex-shrink-0">
                    <CategoryIcon category={category} size={20} withBackground={true} className="!rounded-lg transition-transform group-hover:scale-110" />
                </div>
                <span className="text-sm font-medium text-gray-700 leading-tight group-hover:text-gov-900">
                    {category}
                </span>
                </button>
            ))}
            </div>
        </div>
        
        <p className="text-center text-gray-300 text-[10px] mt-12 mb-4">© 2025 智慧纠纷化解平台 · 找阵地</p>
      </main>
    </div>
  );
};
