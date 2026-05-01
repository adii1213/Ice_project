import React from 'react';
import { Users, GraduationCap, BookOpen, FolderOpen, DollarSign, AlertCircle, TrendingUp, Award } from 'lucide-react';
import Stats from '../common/Stats';

const StatsCards = ({ stats, loading }) => {
  const cardData = [
    {
      icon: <Users size={28} />,
      label: 'Total Students',
      value: stats?.total_students || 0,
      color: 'primary',
    },
    {
      icon: <GraduationCap size={28} />,
      label: 'Total Teachers',
      value: stats?.total_teachers || 0,
      color: 'success',
    },
    {
      icon: <BookOpen size={28} />,
      label: 'Active Courses',
      value: stats?.total_courses || 0,
      color: 'warning',
    },
    {
      icon: <FolderOpen size={28} />,
      label: 'Active Batches',
      value: stats?.active_batches || 0,
      color: 'secondary',
    },
    {
      icon: <DollarSign size={28} />,
      label: 'Total Revenue',
      value: `₹${(stats?.total_revenue || 0).toLocaleString('en-IN')}`,
      color: 'success',
    },
    {
      icon: <AlertCircle size={28} />,
      label: 'Pending Payments',
      value: `₹${(stats?.pending_payments || 0).toLocaleString('en-IN')}`,
      color: 'danger',
    },
    {
      icon: <TrendingUp size={28} />,
      label: 'New Enrollments',
      value: stats?.recent_enrollments || 0,
      color: 'primary',
    },
    {
      icon: <Award size={28} />,
      label: 'Certificates Issued',
      value: stats?.certificates_issued || 0,
      color: 'warning',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cardData.map((card, index) => (
        <Stats
          key={index}
          icon={card.icon}
          label={card.label}
          value={card.value}
          color={card.color}
          loading={loading}
        />
      ))}
    </div>
  );
};

export default StatsCards;