import React, { useState } from 'react';
import { Bell, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/helpers';

const Navbar = ({ onMenuClick }) => {
  const { user } = useAuth();
  const [showNotif, setShowNotif] = useState(false);

  const notifications = [
    { id: 1, text: 'New student enrollment received',  time: '5 min ago',  unread: true },
    { id: 2, text: 'Payment received from Rahul Kumar', time: '1 hour ago', unread: true },
    { id: 3, text: 'Batch certificate ready to issue',  time: '2 hours ago', unread: false },
  ];

  const unread = notifications.filter(n => n.unread).length;

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm flex-shrink-0">
      <div className="flex items-center justify-between px-6 h-16">

        {/* Left */}
        <button
          onClick={onMenuClick}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <Menu size={22} className="text-gray-600" />
        </button>

        {/* Right */}
        <div className="flex items-center space-x-4">

          {/* Date */}
          <span className="hidden lg:block text-sm text-gray-500">
            {formatDate(new Date(), 'EEEE, dd MMMM yyyy')}
          </span>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotif(!showNotif)}
              className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Bell size={20} className="text-gray-600" />
              {unread > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-danger-500
                                 text-white text-xs rounded-full flex items-center
                                 justify-center font-bold leading-none">
                  {unread}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotif && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowNotif(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 mt-2 w-80 bg-white rounded-xl
                               shadow-2xl border border-gray-100 z-20 overflow-hidden"
                  >
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                      <span className="font-bold text-gray-900">Notifications</span>
                      <button onClick={() => setShowNotif(false)}>
                        <X size={16} className="text-gray-400" />
                      </button>
                    </div>

                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50
                                    transition-colors cursor-pointer
                                    ${n.unread ? 'bg-primary-50' : ''}`}
                      >
                        <div className="flex items-start space-x-3">
                          {n.unread && (
                            <div className="w-2 h-2 bg-primary-500 rounded-full mt-1.5 flex-shrink-0" />
                          )}
                          <div className="flex-1">
                            <p className="text-sm text-gray-800">{n.text}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{n.time}</p>
                          </div>
                        </div>
                      </div>
                    ))}

                    <div className="px-4 py-3 text-center">
                      <button className="text-sm text-primary-500 font-semibold hover:text-primary-600">
                        View all
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* User */}
          <div className="flex items-center space-x-3 pl-3 border-l border-gray-200">
            <div className="hidden md:block text-right">
              <p className="text-sm font-semibold text-gray-900 leading-tight">
                {user?.full_name}
              </p>
              <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
            </div>
            <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-secondary-500
                            rounded-full flex items-center justify-center
                            text-white font-bold text-sm flex-shrink-0">
              {user?.full_name?.charAt(0) || 'A'}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;