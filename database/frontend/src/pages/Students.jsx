// File: src/pages/Students.jsx
// COMPLETE FILE - Replace entire content

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Edit, Trash2, Eye,
  Download, Users, Search
} from 'lucide-react';

import { studentService }  from '../services/students';
import { useToast }         from '../context/ToastContext';

import Card          from '../components/common/Card';
import Button        from '../components/common/Button';
import DataTable     from '../components/common/DataTable';
import Modal         from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import SearchBar     from '../components/common/SearchBar';
import Badge         from '../components/common/Badge';
import Input         from '../components/common/Input';
import Select        from '../components/common/Select';
import Textarea      from '../components/common/Textarea';

import {
  formatDate,
  downloadCSV,
  validateEmail,
  getInitials
} from '../utils/helpers';

import { GENDERS } from '../utils/constants';


// ── Empty Form ────────────────────────────────────────────────

const emptyForm = {
  full_name:     '',
  username:      '',
  email:         '',
  password:      '',
  phone:         '',
  gender:        '',
  date_of_birth: '',
  address:       '',
};


// ── Component ─────────────────────────────────────────────────

const Students = () => {
  const toast    = useToast();
  const navigate = useNavigate();

  const [students,  setStudents]  = useState([]);
  const [filtered,  setFiltered]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [showForm,  setShowForm]  = useState(false);
  const [showDel,   setShowDel]   = useState(false);
  const [selected,  setSelected]  = useState(null);
  const [deleteId,  setDeleteId]  = useState(null);
  const [saving,    setSaving]    = useState(false);
  const [deleting,  setDeleting]  = useState(false);
  const [form,      setForm]      = useState(emptyForm);
  const [errors,    setErrors]    = useState({});


  // ── Load ──────────────────────────────────────────────────

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      !q
        ? students
        : students.filter(s =>
            s.full_name.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q)     ||
            (s.phone || '').includes(q)
          )
    );
  }, [search, students]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await studentService.getAll();
      setStudents(res.data.users || []);
    } catch {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };


  // ── Handlers ──────────────────────────────────────────────

  const openAdd = () => {
    setSelected(null);
    setForm(emptyForm);
    setErrors({});
    setShowForm(true);
  };

  const openEdit = (s) => {
    setSelected(s);
    setForm({
      full_name:     s.full_name     || '',
      username:      s.username      || '',
      email:         s.email         || '',
      password:      '',
      phone:         s.phone         || '',
      gender:        s.gender        || '',
      date_of_birth: s.date_of_birth || '',
      address:       s.address       || '',
    });
    setErrors({});
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    if (errors[name]) setErrors(er => ({ ...er, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.full_name.trim()) errs.full_name = 'Full name is required';
    if (!form.username.trim())  errs.username  = 'Username is required';
    if (!form.email.trim())     errs.email     = 'Email is required';
    else if (!validateEmail(form.email)) errs.email = 'Invalid email';
    if (!selected && !form.password) errs.password = 'Password is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      setSaving(true);
      if (selected) {
        await studentService.update(selected.user_id, form);
        toast.success('Student updated successfully!');
      } else {
        await studentService.create(form);
        toast.success('Student added successfully!');
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await studentService.delete(deleteId);
      toast.success('Student deactivated');
      setShowDel(false);
      load();
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = () => {
    downloadCSV(
      filtered.map(s => ({
        Name:   s.full_name,
        Email:  s.email,
        Phone:  s.phone  || '',
        Gender: s.gender || '',
        DOB:    s.date_of_birth || '',
        Status: s.is_active ? 'Active' : 'Inactive',
      })),
      'students'
    );
    toast.success('Exported successfully!');
  };


  // ── Table Columns ─────────────────────────────────────────

  const columns = [
    {
      header:   'Student',
      accessor: 'full_name',
      sortable: true,
      render: (row) => (
        <div className="flex items-center space-x-3">
          {/* Avatar */}
          <div
            className="w-10 h-10 rounded-full flex-shrink-0 flex items-center
                       justify-center text-white font-bold text-sm
                       bg-gradient-to-br from-primary-400 to-primary-600"
          >
            {getInitials(row.full_name)}
          </div>

          {/* Name & Username */}
          <div>
            <p className="font-semibold text-gray-900 leading-tight">
              {row.full_name}
            </p>
            <p className="text-xs text-gray-500">@{row.username}</p>
          </div>
        </div>
      ),
    },
    {
      header:   'Email',
      accessor: 'email',
      sortable: true,
    },
    {
      header: 'Phone',
      render: (row) => row.phone || '—',
    },
    {
      header: 'Gender',
      render: (row) => row.gender || '—',
    },
    {
      header:   'Date of Birth',
      accessor: 'date_of_birth',
      render:   (row) => formatDate(row.date_of_birth),
    },
    {
      header: 'Status',
      render: (row) => (
        <Badge variant={row.is_active ? 'success' : 'danger'}>
          {row.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center space-x-1">

          {/* View Profile */}
          <button
            onClick={() => navigate(`/students/${row.user_id}/profile`)}
            className="p-2 text-success-500 hover:bg-success-50
                       rounded-lg transition-colors"
            title="View Full Profile"
          >
            <Eye size={16} />
          </button>

          {/* Edit */}
          <button
            onClick={() => openEdit(row)}
            className="p-2 text-primary-500 hover:bg-primary-50
                       rounded-lg transition-colors"
            title="Edit Student"
          >
            <Edit size={16} />
          </button>

          {/* Delete */}
          <button
            onClick={() => { setDeleteId(row.user_id); setShowDel(true); }}
            className="p-2 text-danger-500 hover:bg-danger-50
                       rounded-lg transition-colors"
            title="Deactivate Student"
          >
            <Trash2 size={16} />
          </button>

        </div>
      ),
    },
  ];


  // ── Render ────────────────────────────────────────────────

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row
                      items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-primary-100 rounded-xl
                          flex items-center justify-center">
            <Users className="text-primary-600" size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Student Management
            </h1>
            <p className="text-gray-500 text-sm">
              {filtered.length} students registered
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Button
            variant="outline"
            size="sm"
            icon={<Download size={16} />}
            onClick={handleExport}
          >
            Export CSV
          </Button>

          <Button
            icon={<Plus size={18} />}
            onClick={openAdd}
          >
            Add Student
          </Button>
        </div>
      </div>


      {/* ── Table Card ── */}
      <Card padding={false}>

        {/* Search */}
        <div className="p-5 border-b border-gray-100">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            placeholder="Search by name, email or phone..."
          />
        </div>

        {/* Table */}
        <DataTable
          columns={columns}
          data={filtered}
          loading={loading}
          emptyIcon="👥"
          emptyTitle="No Students Found"
          emptyDescription="Start by adding your first student."
        />
      </Card>


      {/* ── Add / Edit Modal ── */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={selected ? 'Edit Student' : 'Add New Student'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            <Input
              label="Full Name *"
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              error={errors.full_name}
              placeholder="e.g. Rahul Kumar"
            />

            <Input
              label="Username *"
              name="username"
              value={form.username}
              onChange={handleChange}
              error={errors.username}
              placeholder="e.g. rahul.kumar"
            />

            <Input
              label="Email *"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              placeholder="e.g. rahul@email.com"
            />

            <Input
              label={selected
                ? 'Password (leave blank to keep)'
                : 'Password *'
              }
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              placeholder={
                selected
                  ? 'Leave blank to keep current'
                  : 'Min 6 characters'
              }
            />

            <Input
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="e.g. 9876543210"
            />

            <Select
              label="Gender"
              name="gender"
              value={form.gender}
              onChange={handleChange}
              options={GENDERS.map(g => ({ value: g, label: g }))}
              placeholder="Select gender"
            />

            <Input
              label="Date of Birth"
              name="date_of_birth"
              type="date"
              value={form.date_of_birth}
              onChange={handleChange}
            />

          </div>

          <Textarea
            label="Address"
            name="address"
            value={form.address}
            onChange={handleChange}
            rows={2}
            placeholder="Full address"
          />

          {/* Buttons */}
          <div className="flex justify-end space-x-3 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>

            <Button type="submit" loading={saving}>
              {selected ? 'Update Student' : 'Add Student'}
            </Button>
          </div>

        </form>
      </Modal>


      {/* ── Confirm Delete ── */}
      <ConfirmDialog
        isOpen={showDel}
        onClose={() => setShowDel(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Deactivate Student"
        message="Are you sure you want to deactivate this student?
                 Their account will be disabled."
      />

    </div>
  );
};

export default Students;