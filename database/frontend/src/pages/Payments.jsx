import React, { useState, useEffect } from 'react';
import { Plus, CreditCard, AlertCircle, Download } from 'lucide-react';
import { paymentService } from '../services/payments';
import { enrollmentService } from '../services/enrollments';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import SearchBar from '../components/common/SearchBar';
import Badge from '../components/common/Badge';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Tabs from '../components/common/Tabs';
import { formatDate, downloadCSV } from '../utils/helpers';
import { PAYMENT_METHODS } from '../utils/constants';

const Payments = () => {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [pendingList, setPendingList] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const emptyForm = { enrollment_id: '', amount: '', payment_method: 'cash', payment_date: today, transaction_id: '', remarks: '' };
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  useEffect(() => { loadAll(); }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      !q ? payments
        : payments.filter(p =>
            (p.student_name || '').toLowerCase().includes(q) ||
            (p.course_name || '').toLowerCase().includes(q) ||
            (p.batch_name || '').toLowerCase().includes(q)
          )
    );
  }, [search, payments]);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [pRes, pendRes] = await Promise.all([
        paymentService.getAll(),
        paymentService.getPending(),
      ]);
      setPayments(pRes.data.payments);
      setFiltered(pRes.data.payments);
      setPendingList(pendRes.data.pending_payments);
    } catch {
      toast.error('Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    if (errors[name]) setErrors(er => ({ ...er, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.enrollment_id) errs.enrollment_id = 'Please select enrollment';
    if (!form.amount || parseFloat(form.amount) <= 0) errs.amount = 'Valid amount required';
    if (!form.payment_method) errs.payment_method = 'Method required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      setFormLoading(true);
      await paymentService.create({
        ...form,
        amount: parseFloat(form.amount),
        enrollment_id: parseInt(form.enrollment_id),
      });
      toast.success('Payment recorded successfully!');
      setShowForm(false);
      setForm(emptyForm);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setFormLoading(false);
    }
  };

  const totalRevenue = payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
  const totalPending = pendingList.reduce((sum, p) => sum + (parseFloat(p.pending_amount) || 0), 0);

  const tabs = [
    { id: 'all', label: 'All Payments', count: payments.length },
    { id: 'pending', label: 'Pending Fees', count: pendingList.length },
  ];

  const paymentColumns = [
    {
      header: 'Student',
      render: (row) => (
        <div>
          <p className="font-semibold text-gray-900">{row.student_name}</p>
          <p className="text-xs text-gray-500">{row.course_name}</p>
        </div>
      ),
    },
    { header: 'Batch', accessor: 'batch_name' },
    {
      header: 'Amount',
      accessor: 'amount',
      sortable: true,
      render: (r) => (
        <span className="font-bold text-success-600">
          ₹{Number(r.amount).toLocaleString('en-IN')}
        </span>
      ),
    },
    { header: 'Date', accessor: 'payment_date', sortable: true, render: (r) => formatDate(r.payment_date) },
    {
      header: 'Method',
      accessor: 'payment_method',
      render: (r) => (
        <Badge variant="secondary">{r.payment_method.toUpperCase()}</Badge>
      ),
    },
    { header: 'Transaction ID', accessor: 'transaction_id', render: (r) => r.transaction_id || '-' },
    { header: 'Received By', accessor: 'created_by_name' },
  ];

  const pendingColumns = [
    { header: 'Student', accessor: 'student_name', render: (r) => <span className="font-semibold">{r.student_name}</span> },
    { header: 'Course', accessor: 'course_name' },
    { header: 'Batch', accessor: 'batch_name' },
    { header: 'Total Fee', render: (r) => `₹${Number(r.total_fee).toLocaleString('en-IN')}` },
    { header: 'Paid', render: (r) => <span className="text-success-600 font-medium">₹{Number(r.paid_amount).toLocaleString('en-IN')}</span> },
    {
      header: 'Pending',
      render: (r) => (
        <span className="font-bold text-danger-600">
          ₹{Number(r.pending_amount).toLocaleString('en-IN')}
        </span>
      ),
    },
    { header: 'Enrolled On', render: (r) => formatDate(r.enrollment_date) },
    {
      header: 'Action',
      render: (row) => (
        <Button
          size="sm"
          variant="success"
          onClick={() => { setForm(f => ({ ...f, enrollment_id: row.enrollment_id, amount: row.pending_amount })); setShowForm(true); }}
        >
          Collect
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-success-100 rounded-xl flex items-center justify-center">
            <CreditCard className="text-success-600" size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Payment Management</h1>
            <p className="text-gray-500 text-sm">{payments.length} transactions recorded</p>
          </div>
        </div>
        <div className="flex space-x-3">
          <Button variant="outline" size="sm" icon={<Download size={16} />}
            onClick={() => { downloadCSV(payments.map(p => ({ Student: p.student_name, Course: p.course_name, Amount: p.amount, Date: p.payment_date, Method: p.payment_method })), 'payments'); toast.success('Exported!'); }}>
            Export
          </Button>
          <Button icon={<Plus size={18} />} onClick={() => { setForm(emptyForm); setErrors({}); setShowForm(true); }}>
            Record Payment
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-success-500 to-success-700 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-success-100 text-sm font-medium">Total Revenue Collected</p>
              <p className="text-4xl font-bold mt-1">
                ₹{totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
              <p className="text-success-100 text-sm mt-2">From {payments.length} transactions</p>
            </div>
            <div className="text-5xl opacity-60">💰</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-danger-500 to-danger-700 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-danger-100 text-sm font-medium">Total Pending Fees</p>
              <p className="text-4xl font-bold mt-1">
                ₹{totalPending.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
              <p className="text-danger-100 text-sm mt-2">From {pendingList.length} students</p>
            </div>
            <AlertCircle className="opacity-60" size={56} />
          </div>
        </div>
      </div>

      {/* Table */}
      <Card padding={false}>
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row gap-4">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
          <div className="sm:ml-auto">
            <SearchBar value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} placeholder="Search payments..." />
          </div>
        </div>

        {activeTab === 'all' ? (
          <DataTable columns={paymentColumns} data={filtered} loading={loading} emptyIcon="💳" emptyTitle="No Payments Found" />
        ) : (
          <DataTable columns={pendingColumns} data={pendingList} loading={loading} emptyIcon="✅" emptyTitle="No Pending Payments" emptyDescription="All fees are collected!" />
        )}
      </Card>

      {/* Payment Form Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Record New Payment" size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Student Enrollment" name="enrollment_id" value={form.enrollment_id}
            onChange={handleChange} error={errors.enrollment_id}
            options={pendingList.map(p => ({ value: p.enrollment_id, label: `${p.student_name} – ${p.course_name} (Pending: ₹${Number(p.pending_amount).toLocaleString('en-IN')})` }))}
            placeholder="Select enrollment" required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Amount (₹)" name="amount" type="number" value={form.amount} onChange={handleChange} error={errors.amount} required />
            <Select label="Payment Method" name="payment_method" value={form.payment_method} onChange={handleChange}
              options={PAYMENT_METHODS} error={errors.payment_method} required />
            <Input label="Payment Date" name="payment_date" type="date" value={form.payment_date} onChange={handleChange} />
            <Input label="Transaction ID" name="transaction_id" value={form.transaction_id} onChange={handleChange} placeholder="Optional" />
          </div>
          <Input label="Remarks" name="remarks" value={form.remarks} onChange={handleChange} placeholder="Optional notes..." />
          <div className="flex justify-end space-x-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit" loading={formLoading} variant="success">Record Payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Payments;