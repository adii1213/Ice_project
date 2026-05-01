import React from 'react';
import { motion } from 'framer-motion';

const Loading = ({ fullScreen = false, text = 'Loading...' }) => {
  const loadingContent = (
    <div className="flex flex-col items-center justify-center space-y-4">
      <div className="relative">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full"
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl">❄</span>
        </div>
      </div>
      <p className="text-gray-600 font-medium">{text}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white bg-opacity-90 backdrop-blur-sm flex items-center justify-center z-50">
        {loadingContent}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-12">
      {loadingContent}
    </div>
  );
};

export default Loading;