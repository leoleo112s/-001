import React from 'react';
import * as LucideIcons from 'lucide-react';
import { CategoryType } from '../types';
import { CATEGORY_ICONS, CATEGORY_COLORS } from '../constants';

interface CategoryIconProps {
  category: CategoryType;
  size?: number;
  className?: string;
  withBackground?: boolean;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ 
  category, 
  size = 24, 
  className = "", 
  withBackground = true 
}) => {
  const iconName = CATEGORY_ICONS[category] as keyof typeof LucideIcons;
  const IconComponent = LucideIcons[iconName] as React.ElementType;
  const bgColor = CATEGORY_COLORS[category];

  if (!IconComponent) return null;

  if (withBackground) {
    return (
      <div className={`flex items-center justify-center rounded-2xl shadow-sm text-white ${bgColor} ${className}`} style={{ width: size * 2, height: size * 2 }}>
        <IconComponent size={size} strokeWidth={1.5} />
      </div>
    );
  }

  return <IconComponent size={size} className={className} />;
};