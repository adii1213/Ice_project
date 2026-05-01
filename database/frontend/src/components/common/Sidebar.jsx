// File: src/components/common/Sidebar.jsx
// COMPLETE FILE - Replace entire content

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import classNames from 'classnames';

// Icons
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  FolderOpen,
  CreditCard,
  ClipboardCheck,
  BarChart3,
  LogOut,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  AlertCircle,
  Bell,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';


// ── Menu Items ────────────────────────────────────────────────

const menuItems = [
  {
    section: 'MAIN',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard',    path: '/'           },
    ]
  },
  {
    section: 'PEOPLE',
    items: [
      { icon: Users,           label: 'Students',     path: '/students'   },
      { icon: GraduationCap,   label: 'Teachers',     path: '/teachers'   },
    ]
  },
  {
    section: 'ACADEMIC',
    items: [
      { icon: BookOpen,        label: 'Courses',      path: '/courses'    },
      { icon: FolderOpen,      label: 'Batches',      path: '/batches'    },
      { icon: ClipboardCheck,  label: 'Attendance',   path: '/attendance' },
    ]
  },
  {
    section: 'FINANCE',
    items: [
      { icon: CreditCard,      label: 'Payments',     path: '/payments'   },
      { icon: AlertCircle,     label: 'Due Fees',     path: '/due-fees'   },
      { icon: DollarSign,      label: 'Salary',       path: '/salary'     },
    ]
  },
  {
    section: 'MORE',
    items: [
      { icon: Bell,            label: 'Notice Board', path: '/notices'    },
      { icon: BarChart3,       label: 'Reports',      path: '/reports'    },
    ]
  },
];


// ── Sidebar Component ─────────────────────────────────────────

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
        />
      )}

      {/* Sidebar Panel */}
      <motion.aside
        animate={{ width: isOpen ? 240 : 72 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className={classNames(
          'relative flex-shrink-0 h-screen z-40 flex flex-col',
          'bg-gradient-to-b from-slate-900 to-slate-800',
          'overflow-hidden'
        )}
      >

        {/* ── Logo ── */}
        <div className="flex items-center h-16 px-4 border-b border-white/10 flex-shrink-0">
          <div className="w-9 h-9 bg-primary-500 rounded-xl flex items-center
                          justify-center flex-shrink-0 shadow-lg">
            <span className="text-white text-lg font-bold">❄</span>
          </div>

          {isOpen && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="ml-3 overflow-hidden"
            >
              <p className="text-white font-bold text-sm leading-tight whitespace-nowrap">
                ICE Institute
              </p>
              <p className="text-slate-400 text-xs whitespace-nowrap">
                Management System
              </p>
            </motion.div>
          )}
        </div>

        {/* ── Navigation ── */}
        <nav className="flex-1 px-2 py-3 overflow-y-auto overflow-x-hidden
                        scrollbar-thin scrollbar-track-transparent
                        scrollbar-thumb-slate-600">

          {menuItems.map((group, gi) => (
            <div key={gi} className="mb-3">

              {/* Section Label */}
              {isOpen && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-slate-500 text-xs font-bold uppercase
                             tracking-widest px-3 py-2"
                >
                  {group.section}
                </motion.p>
              )}

              {/* Menu Items */}
              {group.items.map((item, ii) => (
                <NavLink
                  key={ii}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    classNames(
                      'flex items-center h-10 rounded-xl mb-0.5',
                      'transition-all duration-200 group relative',
                      isOpen ? 'px-3' : 'justify-center px-0',
                      isActive
                        ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                        : 'text-slate-400 hover:bg-white/10 hover:text-white'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* Icon */}
                      <item.icon
                        size={20}
                        className={classNames(
                          'flex-shrink-0 transition-colors',
                          isActive
                            ? 'text-white'
                            : 'text-slate-400 group-hover:text-white'
                        )}
                      />

                      {/* Label */}
                      {isOpen && (
                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="ml-3 text-sm font-medium whitespace-nowrap"
                        >
                          {item.label}
                        </motion.span>
                      )}

                      {/* Tooltip when collapsed */}
                      {!isOpen && (
                        <div className="absolute left-full ml-3 px-2 py-1
                                        bg-slate-800 text-white text-xs rounded-lg
                                        whitespace-nowrap opacity-0 group-hover:opacity-100
                                        pointer-events-none transition-opacity z-50
                                        shadow-xl border border-slate-700">
                          {item.label}
                        </div>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* ── Divider ── */}
        <div className="mx-4 border-t border-white/10" />

        {/* ── User Profile & Logout ── */}
        <div className="p-3 flex-shrink-0">

          {/* User Info */}
          <div className={classNames(
            'flex items-center rounded-xl p-2 mb-1',
            isOpen ? 'space-x-3' : 'justify-center'
          )}>
            {/* Avatar */}
            <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-primary-600
                            rounded-full flex items-center justify-center
                            flex-shrink-0 text-white text-sm font-bold">
              {user?.full_name?.charAt(0)?.toUpperCase() || 'A'}
            </div>

            {/* Name & Role */}
            {isOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 min-w-0"
              >
                <p className="text-white text-sm font-semibold truncate leading-tight">
                  {user?.full_name || 'Admin'}
                </p>
                <p className="text-slate-400 text-xs capitalize">
                  {user?.role || 'admin'}
                </p>
              </motion.div>
            )}
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className={classNames(
              'flex items-center w-full h-10 rounded-xl',
              'text-slate-400 hover:bg-red-500/20 hover:text-red-400',
              'transition-all duration-200 group',
              isOpen ? 'px-3 space-x-3' : 'justify-center'
            )}
          >
            <LogOut
              size={18}
              className="flex-shrink-0 group-hover:text-red-400 transition-colors"
            />
            {isOpen && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm font-medium"
              >
                Logout
              </motion.span>
            )}

            {/* Tooltip */}
            {!isOpen && (
              <div className="absolute left-full ml-3 px-2 py-1
                              bg-red-900 text-red-200 text-xs rounded-lg
                              whitespace-nowrap opacity-0 group-hover:opacity-100
                              pointer-events-none transition-opacity z-50
                              shadow-xl">
                Logout
              </div>
            )}
          </button>
        </div>

        {/* ── Toggle Button ── */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="absolute -right-3 top-20 w-6 h-6 bg-primary-500
                     rounded-full flex items-center justify-center
                     text-white shadow-lg hover:bg-primary-600
                     transition-colors z-50 border-2 border-slate-900"
        >
          {isOpen
            ? <ChevronLeft  size={14} />
            : <ChevronRight size={14} />
          }
        </button>

      </motion.aside>
    </>
  );
};

export default Sidebar;