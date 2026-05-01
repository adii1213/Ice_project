import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, Eye, Download } from 'lucide-react';
import { studentService } from '../../services/students';
import { useToast } from '../../context/ToastContext';
import Card from '../common/Card';
import Button from '../common/Button';
import Table from '../common/Table';
import Modal from '../common/Modal';
import StudentForm from './StudentForm';
import { formatDate, downloadCSV } from '../../utils/helpers';

const StudentList = () => {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    filterStudents();
  }, [searchTerm, students]);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const response = await studentService.getAll();
      setStudents(response.data.users);
      setFilteredStudents(response.data.users);
    } catch (error) {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const filterStudents = () => {
    if (!searchTerm) {
      setFilteredStudents(students);
      return;
    }

    const filtered = students.filter(
      (student) =>
        student.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.username.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredStudents(filtered);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      try {
        await studentService.delete(id);
        toast.success('Student deleted successfully');
        loadStudents();
      } catch (error) {
        toast.error('Failed to delete student');
      }
    }
  };

  const handleEdit = (student) => {
    setSelectedStudent(student);
    setShowModal(true);
  };

  const handleAdd = () => {
    setSelectedStudent(null);
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setSelectedStudent(null);
    loadStudents();
  };

  const handleExport = () => {
    const exportData = filteredStudents.map(s => ({
      Name: s.full_name,
      Username: s.username,
      Email: s.email,
      Phone: s.phone || 'N/A',
      Gender: s.gender || 'N/A',
      DOB: s.date_of_birth || 'N/A',
      Status: s.is_active ? 'Active' : 'Inactive',
    }));
    downloadCSV(exportData, 'students');
    toast.success('Data exported successfully');
  };

  const columns = [
    {
      header: 'Name',
      accessor: 'full_name',
      render: (row) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white font-bold">
            {row.full_name.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-gray-900">{row.full_name}</p>
            <p className="text-sm text-gray-500">@{row.username}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Email',
      accessor: 'email',
    },
    {
      header: 'Phone',
      accessor: 'phone',
      render: (row) => row.phone || '-',
    },
    {
      header: 'Gender',
      accessor: 'gender',
      render: (row) => row.gender || '-',
    },
    {
      header: 'Date of Birth',
      accessor: 'date_of_birth',
      render: (row) => formatDate(row.date_of_birth),
    },
    {
      header: 'Status',
      accessor: 'is_active',
      render: (row) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold ${
            row.is_active
              ? 'bg-success-100 text-success-700'
              : 'bg-danger-100 text-danger-700'
          }`}
        >
          {row.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleEdit(row)}
            icon={<Edit size={16} />}
          >
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleDelete(row.user_id)}
            icon={<Trash2 size={16} />}
            className="text-danger-500 hover:bg-danger-50"
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Card
        title="Student Management"
        subtitle={`${filteredStudents.length} total students`}
        action={
          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              icon={<Download size={18} />}
            >
              Export
            </Button>
            <Button size="sm" onClick={handleAdd} icon={<Plus size={18} />}>
              Add Student
            </Button>
          </div>
        }
      >
        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by name, email, or username..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Table */}
        <Table columns={columns} data={filteredStudents} loading={loading} />
      </Card>

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={handleModalClose}
        title={selectedStudent ? 'Edit Student' : 'Add New Student'}
        size="lg"
      >
        <StudentForm
          student={selectedStudent}
          onSuccess={handleModalClose}
          onCancel={handleModalClose}
        />
      </Modal>
    </div>
  );
};

export default StudentList;