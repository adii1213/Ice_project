import React, { useState, useEffect } from 'react';
import { DollarSign, RefreshCw, CheckCircle, Download, Zap } from 'lucide-react';
import { salaryService } from '../services/salary';
import { teacherService } from '../services/teachers';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import Select from '../components/common/Select';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Tabs from '../components/common/Tabs';
import { formatDate, downloadCSV } from '../utils/helpers';
import { motion } from 'framer-motion';

const Salary = () => {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [summary, setSummary] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary');
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7));
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [genLoading, setGenLoading] = useState(false);
  const [payLoading, setPayLoading] = useState(false);

  const [genForm, setGenForm] = useState({
    teacher_id: '', month: new Date().toISOString().slice(0, 7),
    bonus: '0', remarks: '',
  });

  const [payForm, setPayForm] = useState({
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'bank_transfer',
    remarks: '',
  });

  useEffect(() => { loadAll(); }, [currentMonth]);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [sRes, tRes, sumRes] = await Promise.all([
        salaryService.getAll({ month: currentMonth }),
        teacherService.getAll(),
        salaryService.getSummary({ month: currentMonth }),
      ]);
      setRecords(sRes.data.salary_records);
      setTeachers(tRes.data.users);
      setSummary(sumRes.data.summary);
      setTotals(sumRes.data.totals);
    } catch {
      toast.error('Failed to load salary data');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!genForm.teacher_id || !genForm.month) {
      toast.error('Select teacher and month');
      return;
    }
    try {
      setGenLoading(true);
      await salaryService.generate({
        ...genForm,
        bonus: parseFloat(genForm.bonus || 0),
      });
      toast.success('Salary generated!');
      setShowGenerateModal(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Generation failed');
    } finally {
      setGenLoading(false);
    }
  };

  const handleBulkGenerate = async () => {
    try {
      setGenLoading(true);
      const res = await salaryService.bulkGenerate({ month: currentMonth });
      toast.success(res.data.message);
      setShowBulkModal(false);
      loadAll();
    } catch {
      toast.error('Bulk generation failed');
    } finally {
      setGenLoading(false);
    }
  };

  const handleMarkPaid = async (e) => {
    e.preventDefault();
    try {
      setPayLoading(true);
      await salaryService.markPaid(selectedRecord.salary_id, payForm);
      toast.success('Marked as paid!');
      setShowPayModal(false);
      loadAll();
    } catch {
      toast.error('Failed to mark as paid');
    } finally {
      setPayLoading(false);
    }
  };

  const tabs = [
    { id: 'summary', label: 'Monthly Summary', icon: '📊' },
    { id: 'records', label: 'All Records', icon: '📋', count: records.length },
  ];

  const summaryColumns = [
    { header: 'Teacher', accessor: 'teacher_name', render: (r) => <span className="font-semibold">{r.teacher_name}</span> },
    { header: 'Employee ID', accessor: 'employee_id' },
    { header: 'Department', accessor: 'department', render: (r) => r.department || '-' },
    { header: 'Base Salary', render: (r) => `₹${Number(r.base_salary).toLocaleString('en-IN')}` },
    { header: 'Allowances', render: (r) => <span className="text-success-600">+₹{Number(r.allowances).toLocaleString('en-IN')}</span> },
    { header: 'Deductions', render: (r) => <span className="text-danger-600">-₹{Number(r.deductions).toLocaleString('en-IN')}</span> },
    { header: 'Bonus', render: (r) => r.bonus > 0 ? <span className="text-warning-600">+₹{Number(r.bonus).toLocaleString('en-IN')}</span> : '-' },
    { header: 'Net Salary', render: (r) => <span className="font-bold text-primary-600">₹{Number(r.net_salary).toLocaleString('en-IN')}</span> },
    {
      header: 'Status',
      render: (r) => (
        <Badge variant={r.payment_status === 'paid' ? 'success' : r.payment_status === 'pending' ? 'warning' : 'danger'}>
          {r.payment_status.toUpperCase()}
        </Badge>
      ),
    },
    {
      header: 'Action',
      render: (row) => (
        row.payment_status === 'pending' ? (
          <Button
            size="sm"
            variant="success"
            icon={<CheckCircle size={14} />}
            onClick={() => { setSelectedRecord(row); setShowPayModal(true); }}
          >
            Mark Paid
          </Button>
        ) : (
          <span className="text-success-600 text-sm font-medium">
            ✓ Paid on {formatDate(row.payment_date)}
          </span>
        )
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-success-100 rounded-xl flex items-center justify-center">
            <DollarSign className="text-success-600" size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Salary Management</h1>
            <p className="text-gray-500 text-sm">Admin only — Generate and manage teacher salaries</p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <Input
            type="month"
            value={currentMonth}
            onChange={(e) => setCurrentMonth(e.target.value)}
            className="w-40"
          />
          <Button variant="outline" icon={<Download size={16} />}
            onClick={() => { downloadCSV(summary.map(s => ({ Teacher: s.teacher_name, Department: s.department, Base: s.base_salary, Net: s.net_salary, Status: s.payment_status })), `salary_${currentMonth}`); toast.success('Exported!'); }}>
            Export
          </Button>
          <Button variant="outline" icon={<Zap size={16} />} onClick={() => setShowBulkModal(true)}>
            Bulk Generate
          </Button>
          <Button icon={<RefreshCw size={16} />} onClick={() => setShowGenerateModal(true)}>
            Generate Salary
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Total Teachers', value: totals.total_teachers || 0, color: 'from-primary-500 to-primary-700', icon: '👩‍🏫' },
          { label: 'Total Payroll', value: `₹${(totals.total_net || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, color: 'from-success-500 to-success-700', icon: '💰' },
          { label: 'Paid', value: `₹${(totals.total_paid || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, color: 'from-secondary-500 to-secondary-700', icon: '✅' },
          { label: 'Pending', value: `₹${(totals.total_pending || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, color: 'from-warning-500 to-warning-700', icon: '⏳' },
        ].map((card, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={`bg-gradient-to-br ${card.color} rounded-2xl p-6 text-white`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white text-opacity-80 text-sm">{card.label}</p>
                <p className="text-2xl font-bold mt-1">{card.value}</p>
              </div>
              <span className="text-4xl">{card.icon}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Table */}
      <Card padding={false}>
        <div className="p-6 border-b border-gray-100">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>
        <DataTable
          columns={summaryColumns}
          data={activeTab === 'summary' ? summary : records}
          loading={loading}
          emptyIcon="💰"
          emptyTitle="No Salary Records"
          emptyDescription={`No salaries generated for ${currentMonth} yet. Click "Bulk Generate" to generate all.`}
        />
      </Card>

      {/* Generate Modal */}
      <Modal isOpen={showGenerateModal} onClose={() => setShowGenerateModal(false)} title="Generate Salary" size="md">
        <form onSubmit={handleGenerate} className="space-y-4">
          <Select
            label="Teacher" value={genForm.teacher_id}
            onChange={(e) => setGenForm(f => ({ ...f, teacher_id: e.target.value }))}
            options={teachers.filter(t => t.is_active).map(t => ({ value: t.user_id, label: t.full_name }))}
            placeholder="Select teacher" required
          />
          <Input
            label="Month" type="month" value={genForm.month}
            onChange={(e) => setGenForm(f => ({ ...f, month: e.target.value }))}
          />
          <Input
            label="Bonus (₹)" type="number" value={genForm.bonus}
            onChange={(e) => setGenForm(f => ({ ...f, bonus: e.target.value }))}
            placeholder="0"
          />
          <Input
            label="Remarks" value={genForm.remarks}
            onChange={(e) => setGenForm(f => ({ ...f, remarks: e.target.value }))}
            placeholder="Optional notes"
          />
          <div className="flex justify-end space-x-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowGenerateModal(false)}>Cancel</Button>
            <Button type="submit" loading={genLoading} variant="success">Generate</Button>
          </div>
        </form>
      </Modal>

      {/* Bulk Generate Modal */}
      <Modal isOpen={showBulkModal} onClose={() => setShowBulkModal(false)} title="Bulk Generate Salaries" size="sm">
        <div className="text-center py-4">
          <div className="w-16 h-16 bg-warning-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Zap className="text-warning-500" size={32} />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">Generate All Salaries</h3>
          <p className="text-gray-500 mb-6">
            This will generate salary records for ALL active teachers for{' '}
            <strong>{currentMonth}</strong>. Already generated records will be skipped.
          </p>
          <div className="flex space-x-3">
            <Button variant="outline" fullWidth onClick={() => setShowBulkModal(false)}>Cancel</Button>
            <Button variant="warning" fullWidth loading={genLoading} onClick={handleBulkGenerate}>
              Generate All
            </Button>
          </div>
        </div>
      </Modal>

      {/* Mark Paid Modal */}
      <Modal isOpen={showPayModal} onClose={() => setShowPayModal(false)} title={`Mark Salary as Paid — ${selectedRecord?.teacher_name}`} size="md">
        <div className="mb-4 p-4 bg-success-50 rounded-xl border border-success-200">
          <p className="text-sm text-success-700 font-medium">Net Salary: <span className="text-xl font-bold">₹{Number(selectedRecord?.net_salary || 0).toLocaleString('en-IN')}</span></p>
          <p className="text-xs text-success-600 mt-1">Month: {selectedRecord?.month}</p>
        </div>
        <form onSubmit={handleMarkPaid} className="space-y-4">
          <Input
            label="Payment Date" type="date" value={payForm.payment_date}
            onChange={(e) => setPayForm(f => ({ ...f, payment_date: e.target.value }))}
          />
          <Select
            label="Payment Method" value={payForm.payment_method}
            onChange={(e) => setPayForm(f => ({ ...f, payment_method: e.target.value }))}
            options={[
              { value: 'bank_transfer', label: 'Bank Transfer' },
              { value: 'cash', label: 'Cash' },
              { value: 'cheque', label: 'Cheque' },
            ]}
          />
          <Input
            label="Remarks" value={payForm.remarks}
            onChange={(e) => setPayForm(f => ({ ...f, remarks: e.target.value }))}
            placeholder="Optional notes"
          />
          <div className="flex justify-end space-x-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowPayModal(false)}>Cancel</Button>
            <Button type="submit" loading={payLoading} variant="success" icon={<CheckCircle size={18} />}>
              Confirm Payment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Salary;