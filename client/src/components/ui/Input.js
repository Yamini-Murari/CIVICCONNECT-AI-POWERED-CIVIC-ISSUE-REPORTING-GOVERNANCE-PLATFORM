'use client';

import { cn } from '@/utils/cn';

const Input = ({ label, error, className, icon, ...props }) => {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label className="text-sm font-semibold text-brand-slate/80 ml-1">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-slate/50 pointer-events-none z-10">
            {icon}
          </div>
        )}
        <input
          className={cn(
            'input-premium',
            icon && 'pl-10',
            error && 'border-brand-red focus:ring-brand-red/20 focus:border-brand-red',
            className
          )}
          {...props}
        />
      </div>
      {error && (
        <p className="text-xs text-brand-red mt-1 ml-1 font-medium">
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;
