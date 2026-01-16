
import React, { useState } from 'react';
import { Home } from './components/Home';
import { Detail } from './components/Detail';
import { AIMediator } from './components/AIMediator';
import { CategoryType } from './types';
import { HashRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';

const AppContent = () => {
    const navigate = useNavigate();
    const location = useLocation();
    
    const state = location.state as { category?: CategoryType; mode?: 'NEAREST' } | null;

    const handleCategorySelect = (category: CategoryType) => {
        navigate('/detail', { state: { category } });
    };

    const handleNearestSelect = () => {
        navigate('/detail', { state: { mode: 'NEAREST' } });
    };

    const handleBack = () => {
        navigate('/');
    };

    return (
        <div className="fixed inset-0 w-full h-full bg-slate-100 flex justify-center items-center">
            <div 
                className="w-full h-full sm:h-[90vh] sm:w-auto bg-white shadow-2xl relative overflow-hidden flex flex-col sm:rounded-[3rem] sm:border-[12px] sm:border-slate-800"
                style={{ aspectRatio: '9/16' }}
            >
                <Routes>
                    <Route 
                        path="/" 
                        element={
                            <Home 
                                onCategorySelect={handleCategorySelect} 
                                onNearestSelect={handleNearestSelect} 
                            />
                        } 
                    />
                    <Route 
                        path="/detail" 
                        element={
                            <Detail 
                                initialCategory={state?.category || (state?.mode === 'NEAREST' ? 'NEAREST' : undefined)}
                                onBack={handleBack} 
                            />
                        } 
                    />
                    <Route 
                        path="/ai-mediator" 
                        element={<AIMediator onBack={handleBack} />} 
                    />
                </Routes>
                
                {/* Simulated Notch for Mobile Look */}
                <div className="hidden sm:block absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-800 rounded-b-2xl z-50"></div>
            </div>
        </div>
    );
};

const App: React.FC = () => {
  return (
    <HashRouter>
        <AppContent />
    </HashRouter>
  );
};

export default App;
