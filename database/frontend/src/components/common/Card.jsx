import React from 'react';
import classNames from 'classnames';
import { motion } from 'framer-motion';

const Card = ({
  children,
  title,
  subtitle,
  action,
  padding = true,
  hover = false,
  className,
  ...props
}) => {
  const cardClasses = classNames(
    'bg-white rounded-xl shadow-card border border-gray-100',
    {
      'card-hover': hover,
      'p-6': padding,
    },
    className
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cardClasses}
      {...props}
    >
      {(title || action) && (
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
          <div>
            {title && (
              <h3 className="text-lg font-bold text-gray-900">{title}</h3>
            )}
            {subtitle && (
              <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </motion.div>
  );
};

export default Card;