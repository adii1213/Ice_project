import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, BookOpen, Clock, DollarSign } from 'lucide-react';
import { courseService } from '../services/courses';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import SearchBar from '../components/common/SearchBar';
import Input from '../components/common/Input';
import Textarea from '../components/common/Textarea';
import Badge from '../components/common/Badge';
import Loading from '../components/common/Loading';
import EmptyState from '../components/common/EmptyState';
import { motion } from 'framer-motion';

const Courses = () => {
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const emptyForm = {
    course_code: '', course_name: '', description: '',
    duration_months: '', fee: '',
  };
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  useEffect(() => { loadCourses(); }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      !q ? courses
        : courses.filter(c =>
            c.course_name.toLowerCase().includes(q) ||
            c.course_code.toLowerCase().includes(q)
          )
    );
  }, [search, courses]);

  const loadCourses = async () => {
    try {
      setLoading(true);
      const res = await courseService.getAll();
      setCourses(res.data.courses);
    } catch {
      toast.error('Failed to load courses');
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
    if (!form.course_code.trim()) errs.course_code = 'Course code required';
    if (!form.course_name.trim()) errs.course_name = 'Course name required';
    if (!form.duration_months) errs.duration_months = 'Duration required';
    if (!form.fee) errs.fee = 'Fee required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      setFormLoading(true);
      const payload = {
        ...form,
        duration_months: parseInt(form.duration_months),
        fee: parseFloat(form.fee),
      };
      if (selectedCourse) {
        await courseService.update(selectedCourse.course_id, payload);
        toast.success('Course updated!');
      } else {
        await courseService.create(payload);
        toast.success('Course created!');
      }
      setShowForm(false);
      loadCourses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleteLoading(true);
      await courseService.delete(deleteId);
      toast.success('Course deleted!');
      setShowConfirm(false);
      loadCourses();
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleteLoading(false);
    }
  };

  const openEdit = (course) => {
    setSelectedCourse(course);
    setForm({
      course_code: course.course_code,
      course_name: course.course_name,
      description: course.description || '',
      duration_months: course.duration_months,
      fee: course.fee,
    });
    setErrors({});
    setShowForm(true);
  };

  const courseColors = [
    'from-primary-400 to-primary-600',
    'from-success-400 to-success-600',
    'from-warning-400 to-warning-600',
    'from-danger-400 to-danger-600',
    'from-secondary-400 to-secondary-600',
    'from-purple-400 to-purple-600',
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
            <BookOpen className="text-primary-600" size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Course Management</h1>
            <p className="text-gray-500 text-sm">{filtered.length} courses available</p>
          </div>
        </div>
        <Button
          icon={<Plus size={18} />}
          onClick={() => {
            setSelectedCourse(null);
            setForm(emptyForm);
            setErrors({});
            setShowForm(true);
          }}
        >
          Add Course
        </Button>
      </div>

      {/* Search */}
      <SearchBar
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onClear={() => setSearch('')}
        placeholder="Search courses by name or code..."
      />

      {/* Course Grid Cards */}
      {loading ? (
        <Loading />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="📚"
          title="No Courses Found"
          description="Start by adding your first course."
          action={() => { setSelectedCourse(null); setForm(emptyForm); setShowForm(true); }}
          actionLabel="Add Course"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((course, index) => (
            <motion.div
              key={course.course_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-2xl shadow-card border border-gray-100 overflow-hidden hover:shadow-hover transition-all duration-300 group"
            >
              {/* Card Top Banner */}
              <div className={`bg-gradient-to-r ${courseColors[index % courseColors.length]} p-6`}>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-white text-xs font-bold bg-white bg-opacity-20 px-3 py-1 rounded-full">
                      {course.course_code}
                    </span>
                    <h3 className="text-white font-bold text-xl mt-3 leading-tight">
                      {course.course_name}
                    </h3>
                  </div>
                  <BookOpen className="text-white opacity-60" size={32} />
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5">
                <p className="text-gray-500 text-sm line-clamp-2 mb-4 min-h-[2.5rem]">
                  {course.description || 'No description available.'}
                </p>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-gray-50 rounded-xl p-3 flex items-center space-x-2">
                    <Clock size={16} className="text-primary-500" />
                    <div>
                      <p className="text-xs text-gray-500">Duration</p>
                      <p className="text-sm font-bold text-gray-900">
                        {course.duration_months} Months
                      </p>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3 flex items-center space-x-2">
                    <DollarSign size={16} className="text-success-500" />
                    <div>
                      <p className="text-xs text-gray-500">Fee</p>
                      <p className="text-sm font-bold text-gray-900">
                        ₹{Number(course.fee).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <Badge variant={course.is_active ? 'success' : 'danger'}>
                    {course.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                  <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEdit(course)}
                      className="p-2 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100 transition-colors"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => { setDeleteId(course.course_id); setShowConfirm(true); }}
                      className="p-2 bg-danger-50 text-danger-600 rounded-lg hover:bg-danger-100 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={selectedCourse ? 'Edit Course' : 'Create New Course'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Course Code" name="course_code" value={form.course_code}
              onChange={handleChange} error={errors.course_code}
              placeholder="e.g. CS101" required
            />
            <Input
              label="Course Name" name="course_name" value={form.course_name}
              onChange={handleChange} error={errors.course_name}
              placeholder="e.g. Python Programming" required
            />
            <Input
              label="Duration (Months)" name="duration_months" type="number"
              value={form.duration_months} onChange={handleChange}
              error={errors.duration_months} placeholder="e.g. 6" required
            />
            <Input
              label="Fee (₹)" name="fee" type="number" value={form.fee}
              onChange={handleChange} error={errors.fee}
              placeholder="e.g. 15000" required
            />
          </div>
          <Textarea
            label="Description" name="description" value={form.description}
            onChange={handleChange}
            placeholder="Enter course description..."
            rows={4}
          />
          <div className="flex justify-end space-x-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={formLoading}>
              {selectedCourse ? 'Update Course' : 'Create Course'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete Course"
        message="Are you sure you want to delete this course? All associated data may be affected."
      />
    </div>
  );
};

export default Courses;