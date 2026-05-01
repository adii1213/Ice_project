import React from 'react';
import classNames from 'classnames';

const Badge = ({ children, variant = 'primary', size = 'md' }) => {
  const variants = {
    primary:   'bg-primary-100 text-primary-700 border border-primary-200',
    success:   'bg-success-100 text-success-700 border border-success-200',
    warning:   'bg-warning-100 text-warning-700 border border-warning-200',
    danger:    'bg-danger-100 text-danger-700 border border-danger-200',
    secondary: 'bg-blue-100 text-blue-700 border border-blue-200',
    dark:      'bg-gray-100 text-gray-700 border border-gray-200',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-xs',
    lg: 'px-4 py-1.5 text-sm',
  };

  return (
    <span
      className={classNames(
        'inline-flex items-center font-semibold rounded-full',
        variants[variant],
        sizes[size]
      )}
    >
      {children}
    </span>
  );
};

export default Badge;