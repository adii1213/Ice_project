import React, { useState, useEffect } from 'react';
import { AlertCircle, Download, Phone, Mail } from 'lucide-react';
import { feeService } from '../services/fees';
import { paymentService } from '../services/payments';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import Select from '../components/common/Select';
import Input from '../components/common/Input';
import { formatDate, downloadCSV } from '../utils/helpers';
import { PAYMENT_METHODS } from '../utils/constants';
import { motion } from 'framer-motion';

const DueFees = () => {
  const toast = useToast();
  const [dueList, setDueList] = useState([]);
  const [totalDue, setTotalDue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [payLoading, setPayLoading] = useState(false);
  const [pendingList, setPendingList] = useState([]);
  const [search, setSearch] = useState('');

  const today = new Date().toISOString().split('T')[0];
  const [payForm, setPayForm] = useState({
    enrollment_id: '', amount: '',
    payment_method: 'cash', payment_date: today,
    transaction_id: '', remarks: '',
  });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [dueRes, pendRes] = await Promise.all([
        feeService.getDueReport(),
        paymentService.getPending(),
      ]);
      setDueList(dueRes.data.due_report);
      setTotalDue(dueRes.data.total_due);
      setPendingList(pendRes.data.pending_payments);
    } catch {
      toast.error('Failed to load due fees');
    } finally {
      setLoading(false);
    }
  };

  const openPayModal = (student) => {
    setSelectedStudent(student);
    const pending = pendingList.find(p => p.student_name === student.student_name && p.course_name === student.course_name);
    setPayForm({
      enrollment_id: pending?.enrollment_id || '',
      amount: student.due_amount || '',
      payment_method: 'cash',
      payment_date: today,
      transaction_id: '',
      remarks: '',
    });
    setShowPayModal(true);
  };

  const handlePay = async (e) => {
    e.preventDefault();
    if (!payForm.enrollment_id || !payForm.amount) { toast.error('Fill required fields'); return; }
    try {
      setPayLoading(true);
      await paymentService.create({
        ...payForm,
        amount: parseFloat(payForm.amount),
        enrollment_id: parseInt(payForm.enrollment_id),
      });
      toast.success('Payment recorded!');
      setShowPayModal(false);
      loadData();
    } catch {
      toast.error('Payment failed');
    } finally {
      setPayLoading(false);
    }
  };

  const filtered = dueList.filter(d =>
    d.student_name.toLowerCase().includes(search.toLowerCase()) ||
    d.course_name.toLowerCase().includes(search.toLowerCase())
  );

  const getDueSeverity = (amount, days) => {
    if (amount > 10000 || days > 60) return { color: 'bg-danger-100 border-danger-300', badge: '🔴 High' };
    if (amount > 5000 || days > 30) return { color: 'bg-warning-100 border-warning-300', badge: '🟡 Medium' };
    return { color: 'bg-blue-50 border-blue-200', badge: '🟢 Low' };
  };

  const columns = [
    {
      header: 'Student',
      render: (row) => (
        <div>
          <p className="font-semibold text-gray-900">{row.student_name}</p>
          <div className="flex items-center space-x-3 mt-1">
            <span className="flex items-center text-xs text-gray-500">
              <Mail size={11} className="mr-1" />{row.email}
            </span>
            {row.phone && (
              <span className="flex items-center text-xs text-gray-500">
                <Phone size={11} className="mr-1" />{row.phone}
              </span>
            )}
          </div>
        </div>
      ),
    },
    { header: 'Course', accessor: 'course_name' },
    { header: 'Batch', accessor: 'batch_name' },
    { header: 'Enrolled', render: (r) => formatDate(r.enrollment_date) },
    { header: 'Total Fee', render: (r) => `₹${Number(r.total_fee).toLocaleString('en-IN')}` },
    { header: 'Paid', render: (r) => <span className="text-success-600 font-medium">₹{Number(r.paid_amount).toLocaleString('en-IN')}</span> },
    {
      header: 'Due Amount',
      render: (r) => (
        <span className="text-xl font-bold text-danger-600">
          ₹{Number(r.due_amount).toLocaleString('en-IN')}
        </span>
      ),
    },
    { header: 'Days Overdue', render: (r) => <span className={r.days_since_enrollment > 30 ? 'text-danger-600 font-bold' : 'text-gray-600'}>{r.days_since_enrollment}d</span> },
    { header: 'Last Payment', render: (r) => r.last_payment_date ? formatDate(r.last_payment_date) : <span className="text-danger-500 font-medium">Never</span> },
    {
      header: 'Action',
      render: (row) => (
        <Button size="sm" variant="success" onClick={() => openPayModal(row)}>
          Collect Fee
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-danger-100 rounded-xl flex items-center justify-center">
            <AlertCircle className="text-danger-600" size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Due Fees Report</h1>
            <p className="text-gray-500 text-sm">{dueList.length} students have pending fees</p>
          </div>
        </div>
        <Button variant="outline" icon={<Download size={16} />}
          onClick={() => { downloadCSV(filtered.map(d => ({ Student: d.student_name, Course: d.course_name, Due: d.due_amount, Days: d.days_since_enrollment })), 'due_fees'); toast.success('Exported!'); }}>
          Export Report
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-danger-500 to-danger-700 rounded-2xl p-6 text-white"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-danger-100 text-sm">Total Due Amount</p>
              <p className="text-3xl font-bold mt-1">₹{totalDue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
            </div>
            <AlertCircle size={40} className="opacity-60" />
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="bg-gradient-to-br from-warning-500 to-warning-700 rounded-2xl p-6 text-white"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-warning-100 text-sm">Students with Due Fees</p>
              <p className="text-3xl font-bold mt-1">{dueList.length}</p>
            </div>
            <span className="text-5xl opacity-60">👥</span>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl p-6 text-white"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-primary-100 text-sm">Average Due Per Student</p>
              <p className="text-3xl font-bold mt-1">
                ₹{dueList.length ? Math.round(totalDue / dueList.length).toLocaleString('en-IN') : 0}
              </p>
            </div>
            <span className="text-5xl opacity-60">📊</span>
          </div>
        </motion.div>
      </div>

      {/* Search + Table */}
      <Card padding={false}>
        <div className="p-6 border-b border-gray-100">
          <input
            type="text"
            placeholder="Search by student name or course..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          loading={loading}
          emptyIcon="✅"
          emptyTitle="No Due Fees!"
          emptyDescription="All students are up to date with their payments."
        />
      </Card>

      {/* Pay Modal */}
      <Modal isOpen={showPayModal} onClose={() => setShowPayModal(false)} title={`Collect Fee — ${selectedStudent?.student_name}`} size="md">
        <div className="mb-4 p-4 bg-danger-50 rounded-xl border border-danger-200">
          <p className="text-sm text-danger-700">
            Due Amount: <span className="text-xl font-bold text-danger-800">₹{Number(selectedStudent?.due_amount || 0).toLocaleString('en-IN')}</span>
          </p>
          <p className="text-xs text-danger-600 mt-1">{selectedStudent?.course_name} — {selectedStudent?.batch_name}</p>
        </div>
        <form onSubmit={handlePay} className="space-y-4">
          <Select
            label="Enrollment"
            value={payForm.enrollment_id}
            onChange={(e) => setPayForm(f => ({ ...f, enrollment_id: e.target.value }))}
            options={pendingList.filter(p => p.student_name === selectedStudent?.student_name).map(p => ({
              value: p.enrollment_id,
              label: `${p.course_name} — Pending: ₹${Number(p.pending_amount).toLocaleString('en-IN')}`
            }))}
            placeholder="Select enrollment"
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Amount (₹)" type="number" value={payForm.amount}
              onChange={(e) => setPayForm(f => ({ ...f, amount: e.target.value }))} required />
            <Select label="Method" value={payForm.payment_method}
              onChange={(e) => setPayForm(f => ({ ...f, payment_method: e.target.value }))}
              options={PAYMENT_METHODS} />
            <Input label="Date" type="date" value={payForm.payment_date}
              onChange={(e) => setPayForm(f => ({ ...f, payment_date: e.target.value }))} />
            <Input label="Transaction ID" value={payForm.transaction_id}
              onChange={(e) => setPayForm(f => ({ ...f, transaction_id: e.target.value }))} placeholder="Optional" />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowPayModal(false)}>Cancel</Button>
            <Button type="submit" loading={payLoading} variant="success">Record Payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DueFees;