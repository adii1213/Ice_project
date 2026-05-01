import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Download, CreditCard, BookOpen,
  ClipboardCheck, Award, DollarSign,
  TrendingUp, Phone, Mail, MapPin, Calendar,
  User, Printer
} from 'lucide-react';
import { studentExtService } from '../services/students_extended';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Tabs from '../components/common/Tabs';
import Loading from '../components/common/Loading';
import { formatDate, getInitials } from '../utils/helpers';
import { useReactToPrint } from 'react-to-print';

const StudentProfile = () => {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const toast      = useToast();
  const printRef   = useRef();

  const [profile,   setProfile]   = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await studentExtService.getProfile(id);
      setProfile(res.data);
    } catch {
      toast.error('Failed to load student profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    documentTitle: `Student_Profile_${profile?.student?.full_name}`,
  });

  if (loading) return <Loading />;
  if (!profile) return <div className="text-center py-20 text-gray-500">Student not found</div>;

  const { student, enrollments, attendance, results, payments, certificates, fee_summary } = profile;

  const tabs = [
    { id: 'overview',     label: 'Overview',     icon: '👤' },
    { id: 'courses',      label: 'Courses',       icon: '📚', count: enrollments.length },
    { id: 'attendance',   label: 'Attendance',    icon: '📋', count: attendance.length },
    { id: 'results',      label: 'Results',        icon: '📊', count: results.length },
    { id: 'payments',     label: 'Payments',       icon: '💳', count: payments.length },
    { id: 'certificates', label: 'Certificates',   icon: '🏆', count: certificates.length },
  ];

  const avgAttendance = attendance.length
    ? Math.round(attendance.reduce((s, a) => s + parseFloat(a.percentage || 0), 0) / attendance.length)
    : 0;

  const avgGrade = results.length
    ? (results.reduce((s, r) => s + parseFloat(r.marks_obtained || 0), 0) / results.length).toFixed(1)
    : 0;

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate('/students')}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <ArrowLeft size={22} className="text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Student Profile</h1>
            <p className="text-sm text-gray-500">Complete student information</p>
          </div>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200
                       text-gray-700 rounded-xl text-sm font-medium transition-colors"
          >
            <Printer size={16} /> Print Profile
          </button>

          <button
            onClick={() => navigate(`/students/idcard/${id}`)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600
                       text-white rounded-xl text-sm font-medium transition-colors"
          >
            <CreditCard size={16} /> ID Card
          </button>
        </div>
      </div>

      {/* Profile Hero */}
      <div ref={printRef}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-6"
        >
          <div className="flex flex-col md:flex-row items-center md:items-start gap-5">
            {/* Avatar */}
            <div className="w-24 h-24 rounded-2xl bg-white/20 backdrop-blur flex items-center
                            justify-center text-white text-3xl font-bold flex-shrink-0
                            border-4 border-white/30">
              {getInitials(student.full_name)}
            </div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              <h2 className="text-2xl font-bold text-white">{student.full_name}</h2>
              <p className="text-primary-200 text-sm mt-1">@{student.username}</p>

              <div className="flex flex-wrap gap-3 mt-3 justify-center md:justify-start">
                <div className="flex items-center gap-1.5 text-primary-100 text-sm">
                  <Mail size={14} /> {student.email}
                </div>
                {student.phone && (
                  <div className="flex items-center gap-1.5 text-primary-100 text-sm">
                    <Phone size={14} /> {student.phone}
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-primary-100 text-sm">
                  <Calendar size={14} /> Joined {formatDate(student.created_at)}
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4 text-center">
              {[
                { label: 'Courses',    value: enrollments.length },
                { label: 'Attendance', value: `${avgAttendance}%` },
                { label: 'Avg Marks',  value: avgGrade },
              ].map((s, i) => (
                <div key={i} className="bg-white/15 backdrop-blur rounded-xl p-3">
                  <p className="text-xl font-bold text-white">{s.value}</p>
                  <p className="text-xs text-primary-200">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Fee Summary Bar */}
          <div className="mt-5 bg-white/10 backdrop-blur rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-white text-sm font-medium">Fee Status</span>
              <div className="flex gap-4 text-xs text-primary-200">
                <span>Total: ₹{Number(fee_summary?.total_fee || 0).toLocaleString('en-IN')}</span>
                <span>Paid: ₹{Number(fee_summary?.paid_amount || 0).toLocaleString('en-IN')}</span>
                <span className="text-red-300">Due: ₹{Number(fee_summary?.pending || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>
            <div className="w-full bg-white/20 rounded-full h-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: fee_summary?.total_fee
                    ? `${Math.round((fee_summary.paid_amount / fee_summary.total_fee) * 100)}%`
                    : '0%'
                }}
                transition={{ duration: 1, delay: 0.5 }}
                className="h-2 bg-green-400 rounded-full"
              />
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <Card padding={false} className="mt-5">
          <div className="px-6 pt-4 border-b border-gray-100">
            <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
          </div>

          <div className="p-6">

            {/* OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <User size={16} className="text-primary-500" /> Personal Details
                  </h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Full Name',     value: student.full_name },
                      { label: 'Username',       value: `@${student.username}` },
                      { label: 'Email',          value: student.email },
                      { label: 'Phone',          value: student.phone || '—' },
                      { label: 'Gender',         value: student.gender || '—' },
                      { label: 'Date of Birth',  value: formatDate(student.date_of_birth) },
                      { label: 'Address',        value: student.address || '—' },
                      { label: 'Status',         value: student.is_active ? 'Active' : 'Inactive' },
                    ].map((item, i) => (
                      <div key={i} className="flex justify-between py-2 border-b border-gray-50">
                        <span className="text-sm text-gray-500">{item.label}</span>
                        <span className="text-sm font-medium text-gray-900">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <TrendingUp size={16} className="text-primary-500" /> Academic Summary
                  </h3>

                  {/* Attendance per course */}
                  <div className="space-y-3">
                    {attendance.map((a, i) => (
                      <div key={i} className="p-3 bg-gray-50 rounded-xl">
                        <div className="flex justify-between mb-1">
                          <p className="text-sm font-medium text-gray-800">{a.course_name}</p>
                          <span className={`text-sm font-bold
                            ${parseFloat(a.percentage) >= 75
                              ? 'text-green-600' : 'text-red-500'}`}>
                            {a.percentage}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full ${
                              parseFloat(a.percentage) >= 75 ? 'bg-green-500' : 'bg-red-400'
                            }`}
                            style={{ width: `${Math.min(a.percentage, 100)}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {a.present_days}/{a.total_days} days present
                        </p>
                      </div>
                    ))}

                    {attendance.length === 0 && (
                      <p className="text-gray-400 text-sm text-center py-4">
                        No attendance records yet
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* COURSES */}
            {activeTab === 'courses' && (
              <div className="space-y-4">
                {enrollments.map((enr, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="border border-gray-200 rounded-xl p-4 hover:border-primary-300 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-gray-900">{enr.course_name}</h4>
                        <p className="text-sm text-gray-500">{enr.batch_name} • {enr.timing}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          Enrolled: {formatDate(enr.enrollment_date)}
                        </p>
                      </div>
                      <Badge variant={
                        enr.batch_status === 'ongoing'   ? 'success'   :
                        enr.batch_status === 'upcoming'  ? 'secondary' : 'dark'
                      }>
                        {enr.batch_status}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-3 gap-3 mt-4">
                      <div className="bg-gray-50 rounded-lg p-2 text-center">
                        <p className="text-xs text-gray-500">Total Fee</p>
                        <p className="font-bold text-gray-900">
                          ₹{Number(enr.total_fee).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="bg-green-50 rounded-lg p-2 text-center">
                        <p className="text-xs text-gray-500">Paid</p>
                        <p className="font-bold text-green-600">
                          ₹{Number(enr.paid_amount).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className={`rounded-lg p-2 text-center ${
                        (enr.total_fee - enr.paid_amount) > 0 ? 'bg-red-50' : 'bg-green-50'
                      }`}>
                        <p className="text-xs text-gray-500">Due</p>
                        <p className={`font-bold ${
                          (enr.total_fee - enr.paid_amount) > 0 ? 'text-red-600' : 'text-green-600'
                        }`}>
                          ₹{Number(enr.total_fee - enr.paid_amount).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}

                {enrollments.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    <BookOpen size={32} className="mx-auto mb-2 opacity-40" />
                    <p>No courses enrolled yet</p>
                  </div>
                )}
              </div>
            )}

            {/* ATTENDANCE */}
            {activeTab === 'attendance' && (
              <div className="space-y-4">
                {attendance.map((a, i) => (
                  <div key={i} className="border border-gray-100 rounded-xl p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="font-bold text-gray-900">{a.course_name}</h4>
                        <p className="text-sm text-gray-500">{a.batch_name}</p>
                      </div>
                      <span className={`text-2xl font-bold
                        ${parseFloat(a.percentage) >= 75 ? 'text-green-500' : 'text-red-500'}`}>
                        {a.percentage}%
                      </span>
                    </div>

                    <div className="w-full bg-gray-100 rounded-full h-3 mb-3">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(a.percentage, 100)}%` }}
                        transition={{ duration: 1 }}
                        className={`h-3 rounded-full ${
                          parseFloat(a.percentage) >= 75 ? 'bg-green-500' : 'bg-red-400'
                        }`}
                      />
                    </div>

                    <div className="grid grid-cols-4 gap-3 text-center text-sm">
                      {[
                        { label: 'Total',   value: a.total_days,   color: 'gray'  },
                        { label: 'Present', value: a.present_days, color: 'green' },
                        { label: 'Absent',  value: a.absent_days,  color: 'red'   },
                        { label: 'Late',    value: a.late_days,    color: 'yellow'},
                      ].map((item, j) => (
                        <div key={j} className={`bg-${item.color}-50 rounded-lg py-2`}>
                          <p className={`font-bold text-${item.color}-700`}>{item.value}</p>
                          <p className="text-gray-500 text-xs">{item.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {attendance.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    <ClipboardCheck size={32} className="mx-auto mb-2 opacity-40" />
                    <p>No attendance records yet</p>
                  </div>
                )}
              </div>
            )}

            {/* RESULTS */}
            {activeTab === 'results' && (
              <div className="overflow-x-auto">
                {results.length > 0 ? (
                  <table className="min-w-full">
                    <thead>
                      <tr className="bg-gray-50">
                        {['Exam', 'Course', 'Date', 'Marks', 'Total', '%', 'Grade', 'Status'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-bold
                                                   text-gray-500 uppercase">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {results.map((r, i) => {
                        const pct = ((r.marks_obtained / r.total_marks) * 100).toFixed(1);
                        const passed = r.marks_obtained >= r.passing_marks;
                        return (
                          <tr key={i} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium text-gray-900">{r.exam_name}</td>
                            <td className="px-4 py-3 text-gray-600 text-sm">{r.course_name}</td>
                            <td className="px-4 py-3 text-gray-600 text-sm">{formatDate(r.exam_date)}</td>
                            <td className="px-4 py-3 font-bold text-gray-900">{r.marks_obtained}</td>
                            <td className="px-4 py-3 text-gray-600">{r.total_marks}</td>
                            <td className="px-4 py-3 font-medium text-gray-700">{pct}%</td>
                            <td className="px-4 py-3">
                              <Badge variant={
                                r.grade?.startsWith('A') ? 'success' :
                                r.grade === 'F' ? 'danger' : 'secondary'
                              }>
                                {r.grade}
                              </Badge>
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant={passed ? 'success' : 'danger'}>
                                {passed ? 'Pass' : 'Fail'}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    <TrendingUp size={32} className="mx-auto mb-2 opacity-40" />
                    <p>No exam results yet</p>
                  </div>
                )}
              </div>
            )}

            {/* PAYMENTS */}
            {activeTab === 'payments' && (
              <div className="space-y-3">
                {payments.map((p, i) => (
                  <div key={i}
                    className="flex items-center justify-between p-4
                               border border-gray-100 rounded-xl hover:border-green-200
                               hover:bg-green-50 transition-colors group">
                    <div>
                      <p className="font-semibold text-gray-900">{p.course_name}</p>
                      <p className="text-sm text-gray-500">
                        {p.batch_name} • {formatDate(p.payment_date)} • {p.payment_method?.toUpperCase()}
                      </p>
                      {p.transaction_id && (
                        <p className="text-xs text-gray-400">TXN: {p.transaction_id}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-green-600">
                        ₹{Number(p.amount).toLocaleString('en-IN')}
                      </p>
                      <button
                        onClick={() => navigate(`/payments/receipt/${p.payment_id}`)}
                        className="text-xs text-primary-500 hover:text-primary-700
                                   opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        View Receipt →
                      </button>
                    </div>
                  </div>
                ))}

                {payments.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    <DollarSign size={32} className="mx-auto mb-2 opacity-40" />
                    <p>No payment records yet</p>
                  </div>
                )}
              </div>
            )}

            {/* CERTIFICATES */}
            {activeTab === 'certificates' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {certificates.map((cert, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                    className="border-2 border-amber-200 bg-amber-50 rounded-2xl p-5"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Award className="text-amber-500" size={20} />
                          <span className="font-bold text-gray-900">{cert.course_name}</span>
                        </div>
                        <p className="font-mono text-xs text-amber-700 bg-amber-100
                                      px-3 py-1 rounded-full inline-block">
                          {cert.certificate_number}
                        </p>
                        <p className="text-sm text-gray-600 mt-2">
                          Issued: {formatDate(cert.issue_date)}
                        </p>
                      </div>
                      <Badge variant="warning">Grade: {cert.grade}</Badge>
                    </div>
                  </motion.div>
                ))}

                {certificates.length === 0 && (
                  <div className="col-span-2 text-center py-8 text-gray-400">
                    <Award size={32} className="mx-auto mb-2 opacity-40" />
                    <p>No certificates issued yet</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default StudentProfile;