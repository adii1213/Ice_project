import React, { useState, useEffect } from 'react';
import { Plus, Users, Edit, Eye, FolderOpen, UserPlus } from 'lucide-react';
import { batchService } from '../services/batches';
import { courseService } from '../services/courses';
import { teacherService } from '../services/teachers';
import { enrollmentService } from '../services/enrollments';
import { studentService } from '../services/students';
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
import { formatDate } from '../utils/helpers';
import { BATCH_STATUS } from '../utils/constants';

const Batches = () => {
  const toast = useToast();
  const [batches, setBatches] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const [showBatchForm, setShowBatchForm] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [batchStudents, setBatchStudents] = useState([]);
  const [formLoading, setFormLoading] = useState(false);
  const [enrollLoading, setEnrollLoading] = useState(false);

  const emptyBatchForm = {
    batch_name: '', course_id: '', teacher_id: '',
    start_date: '', end_date: '', timing: '',
    max_students: '30', status: 'upcoming',
  };
  const [batchForm, setBatchForm] = useState(emptyBatchForm);
  const [batchErrors, setBatchErrors] = useState({});

  const emptyEnrollForm = {
    student_id: '', total_fee: '', paid_amount: '0',
    enrollment_date: new Date().toISOString().split('T')[0],
  };
  const [enrollForm, setEnrollForm] = useState(emptyEnrollForm);
  const [enrollErrors, setEnrollErrors] = useState({});

  useEffect(() => { loadAll(); }, []);

  useEffect(() => {
    let data = batches;
    if (activeTab !== 'all') data = batches.filter(b => b.status === activeTab);
    const q = search.toLowerCase();
    setFiltered(
      !q ? data : data.filter(b =>
        b.batch_name.toLowerCase().includes(q) ||
        (b.course_name || '').toLowerCase().includes(q)
      )
    );
  }, [search, batches, activeTab]);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [bRes, cRes, tRes, sRes] = await Promise.all([
        batchService.getAll(),
        courseService.getAll(),
        teacherService.getAll(),
        studentService.getAll(),
      ]);
      setBatches(bRes.data.batches);
      setCourses(cRes.data.courses);
      setTeachers(tRes.data.users);
      setStudents(sRes.data.users);
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleBatchChange = (e) => {
    const { name, value } = e.target;
    setBatchForm(f => ({ ...f, [name]: value }));
    if (batchErrors[name]) setBatchErrors(er => ({ ...er, [name]: '' }));
    if (name === 'course_id') {
      const course = courses.find(c => c.course_id == value);
      if (course) setBatchForm(f => ({ ...f, total_fee: course.fee }));
    }
  };

  const validateBatch = () => {
    const errs = {};
    if (!batchForm.batch_name.trim()) errs.batch_name = 'Batch name required';
    if (!batchForm.course_id) errs.course_id = 'Course required';
    if (!batchForm.start_date) errs.start_date = 'Start date required';
    if (!batchForm.timing.trim()) errs.timing = 'Timing required';
    setBatchErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleBatchSubmit = async (e) => {
    e.preventDefault();
    if (!validateBatch()) return;
    try {
      setFormLoading(true);
      const payload = {
        ...batchForm,
        max_students: parseInt(batchForm.max_students),
        teacher_id: batchForm.teacher_id || undefined,
      };
      if (selectedBatch) {
        await batchService.update(selectedBatch.batch_id, payload);
        toast.success('Batch updated!');
      } else {
        await batchService.create(payload);
        toast.success('Batch created!');
      }
      setShowBatchForm(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEnrollSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!enrollForm.student_id) errs.student_id = 'Student required';
    if (!enrollForm.total_fee) errs.total_fee = 'Fee required';
    setEnrollErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      setEnrollLoading(true);
      await enrollmentService.create({
        ...enrollForm,
        batch_id: selectedBatch.batch_id,
        total_fee: parseFloat(enrollForm.total_fee),
        paid_amount: parseFloat(enrollForm.paid_amount || 0),
      });
      toast.success('Student enrolled successfully!');
      setShowEnrollModal(false);
      setEnrollForm(emptyEnrollForm);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enrollment failed');
    } finally {
      setEnrollLoading(false);
    }
  };

  const viewStudents = async (batch) => {
    setSelectedBatch(batch);
    try {
      const res = await batchService.getStudents(batch.batch_id);
      setBatchStudents(res.data.students);
      setShowStudentsModal(true);
    } catch {
      toast.error('Failed to load students');
    }
  };

  const tabs = [
    { id: 'all', label: 'All Batches', count: batches.length },
    { id: 'ongoing', label: 'Ongoing', count: batches.filter(b => b.status === 'ongoing').length },
    { id: 'upcoming', label: 'Upcoming', count: batches.filter(b => b.status === 'upcoming').length },
    { id: 'completed', label: 'Completed', count: batches.filter(b => b.status === 'completed').length },
  ];

  const statusVariant = { ongoing: 'success', upcoming: 'secondary', completed: 'dark' };

  const columns = [
    {
      header: 'Batch Info',
      accessor: 'batch_name',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-gray-900">{row.batch_name}</p>
          <p className="text-xs text-gray-500 mt-0.5">{row.course_name}</p>
        </div>
      ),
    },
    { header: 'Teacher', accessor: 'teacher_name', render: (r) => r.teacher_name || <span className="text-gray-400 italic">Not assigned</span> },
    { header: 'Start Date', accessor: 'start_date', sortable: true, render: (r) => formatDate(r.start_date) },
    { header: 'Timing', accessor: 'timing', render: (r) => r.timing || '-' },
    {
      header: 'Students',
      render: (row) => (
        <div className="flex items-center space-x-2">
          <Users size={16} className="text-gray-400" />
          <span className="font-medium text-gray-700">
            {row.enrolled_count || 0} / {row.max_students}
          </span>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => (
        <Badge variant={statusVariant[r.status] || 'dark'}>
          {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
        </Badge>
      ),
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center space-x-1">
          <button
            onClick={() => { setSelectedBatch(row); setBatchForm({ batch_name: row.batch_name, course_id: row.course_id, teacher_id: row.teacher_id || '', start_date: row.start_date, end_date: row.end_date || '', timing: row.timing || '', max_students: row.max_students, status: row.status }); setShowBatchForm(true); }}
            className="p-2 text-primary-500 hover:bg-primary-50 rounded-lg"
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={() => viewStudents(row)}
            className="p-2 text-secondary-500 hover:bg-secondary-50 rounded-lg"
            title="View Students"
          >
            <Eye size={16} />
          </button>
          <button
            onClick={() => { setSelectedBatch(row); setEnrollForm({ ...emptyEnrollForm, total_fee: row.fee || '' }); setShowEnrollModal(true); }}
            className="p-2 text-success-500 hover:bg-success-50 rounded-lg"
            title="Enroll Student"
          >
            <UserPlus size={16} />
          </button>
        </div>
      ),
    },
  ];

  const studentColumns = [
    { header: 'Name', accessor: 'full_name', render: (r) => <span className="font-medium">{r.full_name}</span> },
    { header: 'Email', accessor: 'email' },
    { header: 'Phone', accessor: 'phone', render: (r) => r.phone || '-' },
    { header: 'Enrolled On', accessor: 'enrollment_date', render: (r) => formatDate(r.enrollment_date) },
    { header: 'Total Fee', render: (r) => `₹${Number(r.total_fee).toLocaleString('en-IN')}` },
    { header: 'Paid', render: (r) => `₹${Number(r.paid_amount).toLocaleString('en-IN')}` },
    {
      header: 'Pending',
      render: (r) => (
        <span className={r.pending_amount > 0 ? 'text-danger-600 font-semibold' : 'text-success-600 font-semibold'}>
          ₹{Number(r.pending_amount).toLocaleString('en-IN')}
        </span>
      ),
    },
    { header: 'Status', render: (r) => <Badge variant={r.status === 'active' ? 'success' : 'dark'}>{r.status}</Badge> },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-warning-100 rounded-xl flex items-center justify-center">
            <FolderOpen className="text-warning-600" size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Batch Management</h1>
            <p className="text-gray-500 text-sm">{batches.length} total batches</p>
          </div>
        </div>
        <Button
          icon={<Plus size={18} />}
          onClick={() => { setSelectedBatch(null); setBatchForm(emptyBatchForm); setBatchErrors({}); setShowBatchForm(true); }}
        >
          Create Batch
        </Button>
      </div>

      <Card padding={false}>
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
          <div className="sm:ml-auto">
            <SearchBar value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} placeholder="Search batches..." />
          </div>
        </div>
        <DataTable columns={columns} data={filtered} loading={loading} emptyIcon="🗂️" emptyTitle="No Batches Found" />
      </Card>

      {/* Batch Form Modal */}
      <Modal isOpen={showBatchForm} onClose={() => setShowBatchForm(false)} title={selectedBatch ? 'Edit Batch' : 'Create New Batch'} size="lg">
        <form onSubmit={handleBatchSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Batch Name" name="batch_name" value={batchForm.batch_name} onChange={handleBatchChange} error={batchErrors.batch_name} placeholder="e.g. Batch A - Jan 2024" required />
            <Select label="Course" name="course_id" value={batchForm.course_id} onChange={handleBatchChange} error={batchErrors.course_id}
              options={courses.map(c => ({ value: c.course_id, label: `${c.course_code} - ${c.course_name}` }))} placeholder="Select course" required />
            <Select label="Teacher" name="teacher_id" value={batchForm.teacher_id} onChange={handleBatchChange}
              options={teachers.map(t => ({ value: t.user_id, label: t.full_name }))} placeholder="Select teacher" />
            <Input label="Timing" name="timing" value={batchForm.timing} onChange={handleBatchChange} error={batchErrors.timing} placeholder="e.g. 10:00 AM - 12:00 PM" required />
            <Input label="Start Date" name="start_date" type="date" value={batchForm.start_date} onChange={handleBatchChange} error={batchErrors.start_date} required />
            <Input label="End Date" name="end_date" type="date" value={batchForm.end_date} onChange={handleBatchChange} />
            <Input label="Max Students" name="max_students" type="number" value={batchForm.max_students} onChange={handleBatchChange} />
            <Select label="Status" name="status" value={batchForm.status} onChange={handleBatchChange}
              options={BATCH_STATUS.map(s => ({ value: s.value, label: s.label }))} />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowBatchForm(false)}>Cancel</Button>
            <Button type="submit" loading={formLoading}>{selectedBatch ? 'Update Batch' : 'Create Batch'}</Button>
          </div>
        </form>
      </Modal>

      {/* Enroll Modal */}
      <Modal isOpen={showEnrollModal} onClose={() => setShowEnrollModal(false)} title={`Enroll Student – ${selectedBatch?.batch_name}`} size="md">
        <form onSubmit={handleEnrollSubmit} className="space-y-4">
          <Select label="Student" name="student_id" value={enrollForm.student_id}
            onChange={(e) => setEnrollForm(f => ({ ...f, student_id: e.target.value }))}
            error={enrollErrors.student_id}
            options={students.filter(s => s.is_active).map(s => ({ value: s.user_id, label: `${s.full_name} (${s.username})` }))}
            placeholder="Select student" required />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Total Fee (₹)" name="total_fee" type="number" value={enrollForm.total_fee}
              onChange={(e) => setEnrollForm(f => ({ ...f, total_fee: e.target.value }))}
              error={enrollErrors.total_fee} required />
            <Input label="Paid Amount (₹)" name="paid_amount" type="number" value={enrollForm.paid_amount}
              onChange={(e) => setEnrollForm(f => ({ ...f, paid_amount: e.target.value }))} />
            <Input label="Enrollment Date" name="enrollment_date" type="date" value={enrollForm.enrollment_date}
              onChange={(e) => setEnrollForm(f => ({ ...f, enrollment_date: e.target.value }))} />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowEnrollModal(false)}>Cancel</Button>
            <Button type="submit" loading={enrollLoading} variant="success">Enroll Student</Button>
          </div>
        </form>
      </Modal>

      {/* Students Modal */}
      <Modal isOpen={showStudentsModal} onClose={() => setShowStudentsModal(false)} title={`Students – ${selectedBatch?.batch_name}`} size="xl">
        <DataTable columns={studentColumns} data={batchStudents} emptyIcon="👥" emptyTitle="No Students Enrolled" />
      </Modal>
    </div>
  );
};

export default Batches;