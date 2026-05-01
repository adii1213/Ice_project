import React, { useState, useEffect } from 'react';
import { ClipboardCheck, CheckCircle, XCircle, Clock, Calendar } from 'lucide-react';
import { attendanceService } from '../services/attendance';
import { batchService } from '../services/batches';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import Select from '../components/common/Select';
import Input from '../components/common/Input';
import Tabs from '../components/common/Tabs';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import { formatDate } from '../utils/helpers';
import { motion } from 'framer-motion';

const statusConfig = {
  present: { label: 'Present', color: 'bg-success-50 border-success-200 text-success-700', dot: 'bg-success-500', badge: 'success' },
  absent:  { label: 'Absent',  color: 'bg-danger-50 border-danger-200 text-danger-700',   dot: 'bg-danger-500',  badge: 'danger'  },
  late:    { label: 'Late',    color: 'bg-warning-50 border-warning-200 text-warning-700', dot: 'bg-warning-500', badge: 'warning' },
  leave:   { label: 'Leave',   color: 'bg-blue-50 border-blue-200 text-blue-700',          dot: 'bg-blue-500',    badge: 'secondary' },
};

const Attendance = () => {
  const toast = useToast();
  const [batches, setBatches] = useState([]);
  const [activeTab, setActiveTab] = useState('mark');
  const [selectedBatch, setSelectedBatch] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [batchStudents, setBatchStudents] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reportData, setReportData] = useState([]);
  const [historyData, setHistoryData] = useState([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => { loadBatches(); }, []);

  const loadBatches = async () => {
    try {
      const res = await batchService.getAll();
      setBatches(res.data.batches.filter(b => b.status === 'ongoing'));
    } catch {
      toast.error('Failed to load batches');
    }
  };

  const loadStudents = async () => {
    if (!selectedBatch) { toast.warning('Please select a batch'); return; }
    try {
      setLoadingStudents(true);
      const res = await batchService.getStudents(selectedBatch);
      const activeStudents = res.data.students.filter(s => s.status === 'active');
      setBatchStudents(activeStudents);
      const map = {};
      activeStudents.forEach(s => { map[s.user_id] = 'present'; });
      setAttendanceMap(map);
    } catch {
      toast.error('Failed to load students');
    } finally {
      setLoadingStudents(false);
    }
  };

  const setStatus = (studentId, status) => {
    setAttendanceMap(prev => ({ ...prev, [studentId]: status }));
  };

  const markAll = (status) => {
    const map = {};
    batchStudents.forEach(s => { map[s.user_id] = status; });
    setAttendanceMap(map);
  };

  const saveAttendance = async () => {
    if (batchStudents.length === 0) { toast.warning('Load students first'); return; }
    try {
      setSaving(true);
      const records = batchStudents.map(s => ({
        student_id: s.user_id,
        status: attendanceMap[s.user_id] || 'present',
      }));
      await attendanceService.mark({
        batch_id: parseInt(selectedBatch),
        attendance_date: attendanceDate,
        attendance_records: records,
      });
      toast.success('Attendance saved successfully!');
    } catch {
      toast.error('Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const loadReport = async () => {
    if (!selectedBatch) { toast.warning('Please select a batch'); return; }
    try {
      setLoadingReport(true);
      const res = await attendanceService.getReport({ batch_id: parseInt(selectedBatch) });
      setReportData(res.data.report);
      setShowReportModal(true);
    } catch {
      toast.error('Failed to load report');
    } finally {
      setLoadingReport(false);
    }
  };

  const loadHistory = async () => {
    if (!selectedBatch) { toast.warning('Please select a batch'); return; }
    try {
      const res = await attendanceService.getAll({ batch_id: selectedBatch });
      setHistoryData(res.data.attendance);
    } catch {
      toast.error('Failed to load history');
    }
  };

  const counts = {
    present: Object.values(attendanceMap).filter(s => s === 'present').length,
    absent:  Object.values(attendanceMap).filter(s => s === 'absent').length,
    late:    Object.values(attendanceMap).filter(s => s === 'late').length,
    leave:   Object.values(attendanceMap).filter(s => s === 'leave').length,
  };

  const tabs = [
    { id: 'mark',    label: 'Mark Attendance', icon: '✏️' },
    { id: 'history', label: 'Attendance History', icon: '📋' },
  ];

  const historyColumns = [
    { header: 'Date', accessor: 'attendance_date', sortable: true, render: (r) => formatDate(r.attendance_date) },
    { header: 'Student', accessor: 'student_name', render: (r) => <span className="font-medium">{r.student_name}</span> },
    { header: 'Batch', accessor: 'batch_name' },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <Badge variant={statusConfig[r.status]?.badge || 'dark'}>{r.status.charAt(0).toUpperCase() + r.status.slice(1)}</Badge>,
    },
    { header: 'Marked By', accessor: 'marked_by_name' },
  ];

  const reportColumns = [
    { header: 'Student', accessor: 'student_name', sortable: true },
    { header: 'Total Days', accessor: 'total_days' },
    { header: 'Present', accessor: 'present_days', render: (r) => <span className="text-success-600 font-bold">{r.present_days}</span> },
    { header: 'Absent', accessor: 'absent_days', render: (r) => <span className="text-danger-600 font-bold">{r.absent_days}</span> },
    {
      header: 'Attendance %',
      accessor: 'attendance_percentage',
      sortable: true,
      render: (r) => {
        const pct = parseFloat(r.attendance_percentage);
        return (
          <div className="flex items-center space-x-2">
            <div className="flex-1 bg-gray-200 rounded-full h-2 w-20">
              <div
                className={`h-2 rounded-full ${pct >= 75 ? 'bg-success-500' : pct >= 50 ? 'bg-warning-500' : 'bg-danger-500'}`}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
            <span className={`font-bold text-sm ${pct >= 75 ? 'text-success-600' : pct >= 50 ? 'text-warning-600' : 'text-danger-600'}`}>
              {pct}%
            </span>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
            <ClipboardCheck className="text-primary-600" size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Attendance Management</h1>
            <p className="text-gray-500 text-sm">Mark and track student attendance</p>
          </div>
        </div>
      </div>

      <Card padding={false}>
        <div className="p-6 border-b border-gray-100">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={(id) => { setActiveTab(id); if (id === 'history') loadHistory(); }} />
        </div>

        <div className="p-6">
          {/* Controls */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <Select
              label="Select Batch"
              name="batch"
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              options={batches.map(b => ({ value: b.batch_id, label: `${b.batch_name} (${b.course_name})` }))}
              placeholder="Choose a batch"
              className="flex-1"
            />
            <Input
              label="Date"
              type="date"
              value={attendanceDate}
              onChange={(e) => setAttendanceDate(e.target.value)}
              className="flex-1"
            />
            <div className="flex items-end space-x-2">
              <Button onClick={loadStudents} loading={loadingStudents} variant="primary">
                Load Students
              </Button>
              {activeTab === 'mark' && (
                <Button onClick={loadReport} loading={loadingReport} variant="outline">
                  View Report
                </Button>
              )}
            </div>
          </div>

          {/* Mark Attendance */}
          {activeTab === 'mark' && (
            <>
              {batchStudents.length > 0 && (
                <>
                  {/* Summary Counts */}
                  <div className="grid grid-cols-4 gap-4 mb-6">
                    {Object.entries(counts).map(([status, count]) => (
                      <div key={status} className={`p-4 rounded-xl border-2 text-center ${statusConfig[status].color}`}>
                        <p className="text-2xl font-bold">{count}</p>
                        <p className="text-sm font-medium capitalize">{status}</p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Mark All */}
                  <div className="flex items-center space-x-3 mb-6 p-4 bg-gray-50 rounded-xl">
                    <span className="text-sm font-semibold text-gray-600 mr-2">Mark All:</span>
                    {Object.entries(statusConfig).map(([status, cfg]) => (
                      <button
                        key={status}
                        onClick={() => markAll(status)}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold border-2 ${cfg.color} hover:opacity-80 transition-opacity`}
                      >
                        {cfg.label}
                      </button>
                    ))}
                  </div>

                  {/* Student List */}
                  <div className="space-y-3 mb-6 max-h-[500px] overflow-y-auto pr-1">
                    {batchStudents.map((student, index) => {
                      const currentStatus = attendanceMap[student.user_id] || 'present';
                      return (
                        <motion.div
                          key={student.user_id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.02 }}
                          className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:border-primary-300 transition-colors"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                              {student.full_name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{student.full_name}</p>
                              <p className="text-xs text-gray-500">{student.email}</p>
                            </div>
                          </div>

                          <div className="flex space-x-2">
                            {Object.entries(statusConfig).map(([status, cfg]) => (
                              <button
                                key={status}
                                onClick={() => setStatus(student.user_id, status)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 transition-all ${
                                  currentStatus === status
                                    ? cfg.color + ' scale-105 shadow-sm'
                                    : 'border-gray-200 text-gray-400 hover:border-gray-300'
                                }`}
                              >
                                {cfg.label}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={saveAttendance} loading={saving} size="lg" icon={<CheckCircle size={20} />}>
                      Save Attendance ({batchStudents.length} students)
                    </Button>
                  </div>
                </>
              )}

              {batchStudents.length === 0 && !loadingStudents && (
                <div className="text-center py-12 text-gray-500">
                  <ClipboardCheck size={48} className="mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium">Select a batch and click "Load Students"</p>
                  <p className="text-sm">to start marking attendance</p>
                </div>
              )}
            </>
          )}

          {/* History Tab */}
          {activeTab === 'history' && (
            <DataTable columns={historyColumns} data={historyData} emptyIcon="📋" emptyTitle="No Attendance Records" emptyDescription="Load a batch to view history." />
          )}
        </div>
      </Card>

      {/* Report Modal */}
      <Modal isOpen={showReportModal} onClose={() => setShowReportModal(false)} title="Attendance Report" size="lg">
        <DataTable columns={reportColumns} data={reportData} emptyIcon="📊" emptyTitle="No Report Data" />
      </Modal>
    </div>
  );
};

export default Attendance;