import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart,
  Area, Legend
} from 'recharts';
import {
  Users, GraduationCap, BookOpen, FolderOpen,
  DollarSign, AlertCircle, TrendingUp, Award,
  ArrowRight, Plus, Clock, CalendarDays,
  ChevronRight, Wallet, Activity, Zap,
  MoreHorizontal, RefreshCw
} from 'lucide-react';
import { dashboardService } from '../../services/dashboard';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

// ─── Animated Counter ─────────────────────────────────────────
const AnimatedNumber = ({ value, prefix = '', suffix = '' }) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const num = typeof value === 'string'
      ? parseFloat(value.replace(/[^0-9.]/g, '')) || 0
      : value || 0;

    let start = 0;
    const duration = 1200;
    const step = num / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= num) {
        setDisplay(num);
        clearInterval(timer);
      } else {
        setDisplay(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [value]);

  const formatted = display >= 100000
    ? `${(display / 100000).toFixed(1)}L`
    : display >= 1000
    ? `${(display / 1000).toFixed(1)}K`
    : Math.round(display);

  return <span>{prefix}{formatted}{suffix}</span>;
};

// ─── Stat Mini Card ───────────────────────────────────────────
const MiniStat = ({ icon: Icon, label, value, prefix, color, delay, onClick }) => (
  <motion.div
    initial={{ opacity: 0, y: 20, scale: 0.95 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ delay, type: 'spring', stiffness: 200 }}
    whileHover={{
      y: -6,
      boxShadow: '0 20px 40px -12px rgba(0,0,0,0.15)',
      transition: { duration: 0.2 }
    }}
    whileTap={{ scale: 0.97 }}
    onClick={onClick}
    className="bg-white rounded-2xl p-4 border border-gray-100 cursor-pointer
               group relative overflow-hidden"
  >
    {/* Background Decoration */}
    <div className={`absolute -right-4 -top-4 w-20 h-20 rounded-full opacity-10
                     bg-${color}-500 group-hover:opacity-20 transition-opacity`} />

    <div className="flex items-center justify-between relative z-10">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide
                      truncate mb-1">
          {label}
        </p>
        <p className="text-2xl font-bold text-gray-900 leading-none">
          <AnimatedNumber value={value} prefix={prefix} />
        </p>
      </div>

      <div className={`w-10 h-10 rounded-xl flex items-center justify-center
                       flex-shrink-0 ml-3
                       bg-${color}-100 text-${color}-600
                       group-hover:bg-${color}-500 group-hover:text-white
                       transition-colors duration-200`}>
        <Icon size={20} />
      </div>
    </div>
  </motion.div>
);

// ─── Quick Action Button ──────────────────────────────────────
const QuickAction = ({ icon: Icon, label, color, onClick, delay }) => (
  <motion.button
    initial={{ opacity: 0, scale: 0.8 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ delay, type: 'spring' }}
    whileHover={{ scale: 1.05 }}
    whileTap={{ scale: 0.95 }}
    onClick={onClick}
    className={`flex flex-col items-center justify-center p-3 rounded-xl
                border-2 border-dashed border-${color}-200
                hover:border-${color}-400 hover:bg-${color}-50
                transition-all duration-200 group`}
  >
    <div className={`w-9 h-9 rounded-lg bg-${color}-100 text-${color}-600
                     flex items-center justify-center mb-2
                     group-hover:bg-${color}-500 group-hover:text-white
                     transition-colors`}>
      <Icon size={18} />
    </div>
    <span className="text-xs font-semibold text-gray-600 group-hover:text-gray-900">
      {label}
    </span>
  </motion.button>
);

// ─── Chart Colors ─────────────────────────────────────────────
const COLORS = ['#4361EE', '#06D6A0', '#FFB703', '#EF476F',
                '#118AB2', '#7B2CBF', '#FF6B6B', '#48BFE3'];

// ─── Custom Tooltip ───────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white px-4 py-3 rounded-xl shadow-xl border border-gray-100">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-sm font-bold" style={{ color: p.color }}>
          ₹{Number(p.value).toLocaleString('en-IN')}
        </p>
      ))}
    </div>
  );
};

// ─── Main Dashboard ───────────────────────────────────────────
const DashboardHome = () => {
  const navigate = useNavigate();
  const { user }  = useAuth();
  const toast     = useToast();

  const [stats,       setStats]       = useState(null);
  const [revenue,     setRevenue]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [activeChart, setActiveChart] = useState('bar');

  useEffect(() => {
    loadData();
    // Auto refresh every 60 seconds
    const timer = setInterval(loadData, 60000);
    return () => clearInterval(timer);
  }, []);

  const loadData = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      else setLoading(true);

      const [sRes, rRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getRevenueChart(),
      ]);

      setStats(sRes.data.stats);
      setRevenue(rRes.data.revenue_data || []);

      if (showToast) toast.success('Dashboard refreshed!');
    } catch (err) {
      console.error(err);
      if (showToast) toast.error('Refresh failed');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return { text: 'Good Morning',   emoji: '🌅' };
    if (h < 17) return { text: 'Good Afternoon',  emoji: '☀️' };
    return             { text: 'Good Evening',    emoji: '🌙' };
  };

  const greeting = getGreeting();

  // Pie chart data
  const pieData = stats ? [
    { name: 'Collected',  value: stats.total_revenue   || 0 },
    { name: 'Pending',    value: stats.pending_payments || 0 },
  ] : [];

  // Loading skeleton
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-gray-200 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 h-72 bg-gray-200 rounded-2xl" />
          <div className="h-72 bg-gray-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* ── Welcome Banner ── */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative bg-gradient-to-r from-primary-600 via-primary-700 to-indigo-900
                   rounded-2xl overflow-hidden"
      >
        {/* Animated background circles */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div
            animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
            transition={{ duration: 8, repeat: Infinity }}
            className="absolute -right-10 -top-10 w-48 h-48 bg-white/10 rounded-full"
          />
          <motion.div
            animate={{ x: [0, -20, 0], y: [0, 20, 0] }}
            transition={{ duration: 10, repeat: Infinity }}
            className="absolute left-1/3 -bottom-16 w-56 h-56 bg-white/5 rounded-full"
          />
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 6, repeat: Infinity }}
            className="absolute right-1/4 top-0 w-32 h-32 bg-white/5 rounded-full"
          />
        </div>

        <div className="relative z-10 p-6 flex flex-col sm:flex-row items-start
                        sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <motion.span
                animate={{ rotate: [0, 15, -15, 0] }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                className="text-2xl"
              >
                {greeting.emoji}
              </motion.span>
              <span className="text-primary-200 text-sm font-medium flex items-center gap-1">
                <CalendarDays size={14} />
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
                })}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white">
              {greeting.text}, {user?.full_name?.split(' ')[0]}!
            </h1>
            <p className="text-primary-200 text-sm mt-1">
              Here's what's happening at ICE Computer Institute
            </p>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30
                       text-white text-sm font-medium rounded-xl backdrop-blur-sm
                       transition-colors disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </motion.button>
        </div>
      </motion.div>

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStat
          icon={Users}       label="Students"      value={stats?.total_students}
          color="blue"       delay={0.05}
          onClick={() => navigate('/students')}
        />
        <MiniStat
          icon={GraduationCap} label="Teachers"    value={stats?.total_teachers}
          color="emerald"    delay={0.1}
          onClick={() => navigate('/teachers')}
        />
        <MiniStat
          icon={BookOpen}    label="Courses"        value={stats?.total_courses}
          color="amber"      delay={0.15}
          onClick={() => navigate('/courses')}
        />
        <MiniStat
          icon={FolderOpen}  label="Active Batches" value={stats?.active_batches}
          color="violet"     delay={0.2}
          onClick={() => navigate('/batches')}
        />
        <MiniStat
          icon={DollarSign}  label="Revenue"        value={stats?.total_revenue}
          prefix="₹"         color="green"           delay={0.25}
          onClick={() => navigate('/payments')}
        />
        <MiniStat
          icon={AlertCircle} label="Pending Fees"   value={stats?.pending_payments}
          prefix="₹"         color="red"             delay={0.3}
          onClick={() => navigate('/due-fees')}
        />
        <MiniStat
          icon={TrendingUp}  label="New Enrollments" value={stats?.recent_enrollments}
          color="cyan"       delay={0.35}
          onClick={() => navigate('/batches')}
        />
        <MiniStat
          icon={Award}       label="Certificates"   value={stats?.certificates_issued}
          color="orange"     delay={0.4}
          onClick={() => navigate('/reports')}
        />
      </div>

      {/* ── Charts + Side Panel ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Revenue Chart */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900">Revenue Overview</h3>
              <p className="text-xs text-gray-500 mt-0.5">Last 12 months</p>
            </div>

            {/* Chart type toggle */}
            <div className="flex bg-gray-100 rounded-lg p-0.5">
              {[
                { id: 'bar',  label: 'Bar'  },
                { id: 'area', label: 'Area' },
              ].map((type) => (
                <button
                  key={type.id}
                  onClick={() => setActiveChart(type.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all
                    ${activeChart === type.id
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          {revenue.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <AnimatePresence mode="wait">
                {activeChart === 'bar' ? (
                  <BarChart data={revenue}>
                    <defs>
                      <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#4361EE" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#4361EE" stopOpacity={0.4} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                    <XAxis
                      dataKey="month"
                      stroke="#9CA3AF"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => v?.slice(5) || v}
                    />
                    <YAxis
                      stroke="#9CA3AF"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `₹${v >= 1000 ? (v/1000).toFixed(0)+'K' : v}`}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(67,97,238,0.08)' }} />
                    <Bar dataKey="total" fill="url(#barGrad)" radius={[6,6,0,0]} maxBarSize={40} />
                  </BarChart>
                ) : (
                  <AreaChart data={revenue}>
                    <defs>
                      <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#4361EE" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#4361EE" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                    <XAxis
                      dataKey="month"
                      stroke="#9CA3AF"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => v?.slice(5) || v}
                    />
                    <YAxis
                      stroke="#9CA3AF"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `₹${v >= 1000 ? (v/1000).toFixed(0)+'K' : v}`}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="total"
                      stroke="#4361EE"
                      strokeWidth={2.5}
                      fill="url(#areaGrad)"
                    />
                  </AreaChart>
                )}
              </AnimatePresence>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex flex-col items-center justify-center text-gray-400">
              <Activity size={40} className="mb-2 opacity-30" />
              <p className="text-sm">No revenue data yet</p>
              <p className="text-xs">Payments will appear here</p>
            </div>
          )}
        </motion.div>

        {/* Right Side Panel */}
        <div className="space-y-5">

          {/* Fee Collection Donut */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.35 }}
            className="bg-white rounded-2xl border border-gray-100 p-5"
          >
            <h3 className="text-sm font-bold text-gray-900 mb-3">Fee Collection</h3>

            {(stats?.total_revenue || stats?.pending_payments) ? (
              <div className="flex items-center gap-4">
                <div className="w-28 h-28 flex-shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        innerRadius={30}
                        outerRadius={50}
                        paddingAngle={4}
                        dataKey="value"
                        strokeWidth={0}
                      >
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={i === 0 ? '#06D6A0' : '#EF476F'} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2 text-xs flex-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                      <span className="text-gray-600">Collected</span>
                    </div>
                    <span className="font-bold text-gray-900">
                      ₹{(stats?.total_revenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                      <span className="text-gray-600">Pending</span>
                    </div>
                    <span className="font-bold text-gray-900">
                      ₹{(stats?.pending_payments || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="pt-1">
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${Math.round(
                            ((stats?.total_revenue || 0) /
                             ((stats?.total_revenue || 0) + (stats?.pending_payments || 1))
                            ) * 100
                          )}%`
                        }}
                        transition={{ duration: 1, delay: 0.5 }}
                        className="bg-green-400 h-2 rounded-full"
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1 text-center">
                      {Math.round(
                        ((stats?.total_revenue || 0) /
                         ((stats?.total_revenue || 0) + (stats?.pending_payments || 1))
                        ) * 100
                      )}% collected
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-28 flex items-center justify-center text-gray-400 text-sm">
                No fee data yet
              </div>
            )}
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-2xl border border-gray-100 p-5"
          >
            <h3 className="text-sm font-bold text-gray-900 mb-3">Quick Actions</h3>
            <div className="grid grid-cols-3 gap-2">
              <QuickAction
                icon={Plus}           label="Student"
                color="blue"          delay={0.45}
                onClick={() => navigate('/students')}
              />
              <QuickAction
                icon={GraduationCap}  label="Teacher"
                color="emerald"       delay={0.5}
                onClick={() => navigate('/teachers')}
              />
              <QuickAction
                icon={Wallet}         label="Payment"
                color="green"         delay={0.55}
                onClick={() => navigate('/payments')}
              />
              <QuickAction
                icon={FolderOpen}     label="Batch"
                color="violet"        delay={0.6}
                onClick={() => navigate('/batches')}
              />
              <QuickAction
                icon={Clock}          label="Attendance"
                color="cyan"          delay={0.65}
                onClick={() => navigate('/attendance')}
              />
              <QuickAction
                icon={Award}          label="Certificate"
                color="orange"        delay={0.7}
                onClick={() => navigate('/reports')}
              />
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── Bottom Row ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

        {/* Salary Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          whileHover={{ y: -3 }}
          onClick={() => navigate('/salary')}
          className="bg-gradient-to-br from-violet-500 to-purple-700
                     rounded-2xl p-5 text-white cursor-pointer group"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-violet-200 text-xs font-medium">Pending Salaries</p>
              <p className="text-2xl font-bold mt-1">
                ₹{(stats?.pending_salaries || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
              <p className="text-violet-200 text-xs mt-2">
                Click to manage →
              </p>
            </div>
            <motion.div
              animate={{ x: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-10 h-10 bg-white/20 rounded-xl flex items-center
                         justify-center backdrop-blur-sm"
            >
              <DollarSign size={22} />
            </motion.div>
          </div>
        </motion.div>

        {/* Due Fees Alert */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          whileHover={{ y: -3 }}
          onClick={() => navigate('/due-fees')}
          className="bg-gradient-to-br from-rose-500 to-red-700
                     rounded-2xl p-5 text-white cursor-pointer"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-rose-200 text-xs font-medium">Due Fees Alert</p>
              <p className="text-2xl font-bold mt-1">
                ₹{(stats?.pending_payments || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
              <p className="text-rose-200 text-xs mt-2">
                Students have pending fees →
              </p>
            </div>
            <motion.div
              animate={{ rotate: [0, 15, -15, 0] }}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
              className="w-10 h-10 bg-white/20 rounded-xl flex items-center
                         justify-center backdrop-blur-sm"
            >
              <AlertCircle size={22} />
            </motion.div>
          </div>
        </motion.div>

        {/* Recent Activity / Live Clock */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-2xl border border-gray-100 p-5"
        >
          <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
            <Zap size={16} className="text-amber-500" />
            System Status
          </h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Backend</span>
              <span className="flex items-center gap-1.5">
                <motion.div
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-2 h-2 rounded-full bg-green-500"
                />
                <span className="text-green-600 font-medium text-xs">Online</span>
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Database</span>
              <span className="flex items-center gap-1.5">
                <motion.div
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                  className="w-2 h-2 rounded-full bg-green-500"
                />
                <span className="text-green-600 font-medium text-xs">Connected</span>
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Total Users</span>
              <span className="font-bold text-gray-900">
                {(stats?.total_students || 0) + (stats?.total_teachers || 0) + 1}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Active Batches</span>
              <span className="font-bold text-gray-900">
                {stats?.active_batches || 0}
              </span>
            </div>

            <div className="pt-2 border-t border-gray-100">
              <LiveClock />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};


// ─── Live Clock Component ─────────────────────────────────────
const LiveClock = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex items-center justify-center gap-2 text-center">
      <Clock size={14} className="text-primary-500" />
      <span className="text-sm font-mono font-bold text-gray-800">
        {time.toLocaleTimeString('en-US', {
          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
        })}
      </span>
    </div>
  );
};

export default DashboardHome;