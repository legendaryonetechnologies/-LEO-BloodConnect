import React, { useState } from 'react';
import { Droplets } from 'lucide-react';
import { cn } from '../../utils/format';

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ collapsed = false, className }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      {!imgFailed ? (
        <div className="h-9 w-9 shrink-0 rounded-lg bg-white p-1 shadow-xs ring-1 ring-slate-200/80 flex items-center justify-center overflow-hidden dark:bg-slate-800 dark:ring-slate-700">
          <img
            src="https://www.legendaryone.in/logo.png"
            alt="Legendary One"
            className="h-full w-full object-contain"
            onError={() => setImgFailed(true)}
          />
        </div>
      ) : (
        <div className="h-9 w-9 shrink-0 rounded-lg bg-burgundy-700 text-white flex items-center justify-center shadow-xs">
          <Droplets className="h-5 w-5" />
        </div>
      )}
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[14px] font-bold tracking-tight text-slate-900 dark:text-white">
            LEO <span className="text-burgundy-700 dark:text-burgundy-400">BloodConnect</span>
          </div>
          <div className="truncate text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Registry &amp; Traceability
          </div>
        </div>
      )}
    </div>
  );
};
