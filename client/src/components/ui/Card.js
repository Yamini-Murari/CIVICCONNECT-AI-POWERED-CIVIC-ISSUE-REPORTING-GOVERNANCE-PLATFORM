'use client';

import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';

const Card = ({ children, className, hover = true, ...props }) => {
  return (
    <div
      className={cn(
        'premium-card p-6',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
