import React from 'react';
import { motion } from 'framer-motion';
import classNames from 'classnames';

const Stats = ({ icon, label, value, change, color = 'primary', loading }) => {
  const colors = {
    primary: 'bg-primary-50 text-primary-500',
    secondary: 'bg-secondary-50 text-secondary-500',
    success: 'bg-success-50 text-success-500',
    warning: 'bg-warning-50 text-warning-500',
    danger: 'bg-danger-50 text-danger-500',
  };

  const borderColors = {
    primary: 'border-primary-200',
    secondary: 'border-secondary-200',
    success: 'border-success-200',
    warning: 'border-warning-200',
    danger: 'border-danger-200',
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-card p-6 border border-gray-100 animate-pulse">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="h-4 bg-gray-200 rounded w-24 mb-3"></div>
            <div className="h-8 bg-gray-200 rounded w-32"></div>
          </div>
          <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, boxShadow: '0 10px 40px -10px rgba(67, 97, 238, 0.3)' }}
      className="bg-white rounded-xl shadow-card p-6 border border-gray-100 transition-all duration-300 cursor-pointer"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-600 mb-1">{label}</p>
          <h3 className="text-3xl font-bold text-gray-900">{value}</h3>
          {change !== undefined && (
            <div className="mt-2 flex items-center">
              <span
                className={classNames(
                  'text-sm font-semibold',
                  change >= 0 ? 'text-success-500' : 'text-danger-500'
                )}
              >
                {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
              </span>
              <span className="text-xs text-gray-500 ml-2">vs last month</span>
            </div>
          )}
        </div>
        <div className={classNames('p-3 rounded-xl border-2', colors[color], borderColors[color])}>
          {icon}
        </div>
      </div>
    </motion.div>
  );
};

export default Stats;