import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Camera, Save, User, Briefcase, Phone,
  Building, CreditCard, Award, BookOpen, Users
} from 'lucide-react';
import { teacherService } from '../services/teachers';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Badge from '../components/common/Badge';
import Tabs from '../components/common/Tabs';
import { formatDate } from '../utils/helpers';
import { motion } from 'framer-motion';

const TeacherDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const fileInputRef = useRef();

  const [details, setDetails] = useState(null);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');
  const [photoPreview, setPhotoPreview] = useState(null);

  const [form, setForm] = useState({
    qualification: '', specialization: '', experience_years: '',
    joining_date: '', department: '', address: '',
    emergency_contact: '', emergency_contact_name: '',
    bank_account: '', bank_name: '', pan_number: '', aadhar_number: '',
    base_salary: '', allowances: '', deductions: '',
  });

  useEffect(() => { loadDetails(); }, [id]);

  const loadDetails = async () => {
    try {
      setLoading(true);
      const res = await teacherService.getDetails(id);
      const d = res.data.details;
      setDetails(d);
      setBatches(res.data.batches);
      setPhotoPreview(d?.profile_picture ? `http://localhost:5000${d.profile_picture}` : null);
      setForm({
        qualification: d?.qualification || '',
        specialization: d?.specialization || '',
        experience_years: d?.experience_years || '',
        joining_date: d?.joining_date || '',
        department: d?.department || '',
        address: d?.address || '',
        emergency_contact: d?.emergency_contact || '',
        emergency_contact_name: d?.emergency_contact_name || '',
        bank_account: d?.bank_account || '',
        bank_name: d?.bank_name || '',
        pan_number: d?.pan_number || '',
        aadhar_number: d?.aadhar_number || '',
        base_salary: d?.base_salary || '',
        allowances: d?.allowances || '',
        deductions: d?.deductions || '',
      });
    } catch {
      toast.error('Failed to load teacher details');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await teacherService.updateDetails(id, form);
      toast.success('Details updated successfully!');
      loadDetails();
    } catch {
      toast.error('Failed to update details');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Photo must be less than 5MB'); return; }

    const reader = new FileReader();
    reader.onloadend = async () => {
      setPhotoPreview(reader.result);
      try {
        await teacherService.uploadPhoto(id, reader.result);
        toast.success('Photo uploaded!');
      } catch {
        toast.error('Photo upload failed');
      }
    };
    reader.readAsDataURL(file);
  };

  const tabs = [
    { id: 'personal', label: 'Personal Info', icon: '👤' },
    { id: 'professional', label: 'Professional', icon: '💼' },
    { id: 'banking', label: 'Banking & Salary', icon: '🏦' },
    { id: 'batches', label: 'Assigned Batches', icon: '📚', count: batches.length },
  ];

  const netSalary = (parseFloat(form.base_salary) || 0) +
    (parseFloat(form.allowances) || 0) -
    (parseFloat(form.deductions) || 0);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/teachers')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={22} className="text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Teacher Profile</h1>
            <p className="text-gray-500 text-sm">Admin view — Full details</p>
          </div>
        </div>
        <Button onClick={handleSave} loading={saving} icon={<Save size={18} />}>
          Save Changes
        </Button>
      </div>

      {/* Profile Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-success-600 to-success-800 rounded-2xl p-8 text-white relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-32 -mt-32" />
        <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-8 relative z-10">
          {/* Photo */}
          <div className="relative flex-shrink-0">
            <div className="w-32 h-32 rounded-2xl overflow-hidden bg-white bg-opacity-20 border-4 border-white border-opacity-30">
              {photoPreview ? (
                <img src={photoPreview} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-5xl font-bold text-white">
                    {details?.full_name?.charAt(0) || 'T'}
                  </span>
                </div>
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 w-9 h-9 bg-white rounded-full flex items-center justify-center shadow-lg hover:bg-gray-100 transition-colors"
            >
              <Camera size={18} className="text-gray-700" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoChange}
            />
          </div>

          {/* Info */}
          <div className="text-center md:text-left flex-1">
            <h2 className="text-3xl font-bold">{details?.full_name}</h2>
            <p className="text-success-100 mt-1">{details?.email}</p>
            <div className="flex flex-wrap gap-3 mt-4 justify-center md:justify-start">
              <span className="bg-white bg-opacity-20 px-4 py-1.5 rounded-full text-sm font-medium">
                📋 {details?.employee_id || 'No ID'}
              </span>
              <span className="bg-white bg-opacity-20 px-4 py-1.5 rounded-full text-sm font-medium">
                🏢 {details?.department || 'No Department'}
              </span>
              <span className="bg-white bg-opacity-20 px-4 py-1.5 rounded-full text-sm font-medium">
                📅 Joined {formatDate(details?.joining_date)}
              </span>
              <Badge variant={details?.is_active ? 'success' : 'danger'}>
                {details?.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </div>
          </div>

          {/* Salary Preview */}
          <div className="bg-white bg-opacity-15 backdrop-blur-sm rounded-xl p-5 text-center min-w-[160px]">
            <p className="text-success-100 text-sm mb-1">Monthly Salary</p>
            <p className="text-3xl font-bold">₹{netSalary.toLocaleString('en-IN')}</p>
            <p className="text-success-200 text-xs mt-1">Net payable</p>
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <Card padding={false}>
        <div className="p-6 border-b border-gray-100">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>

        <div className="p-6">
          {/* Personal Info Tab */}
          {activeTab === 'personal' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center space-x-2">
                    <User size={18} className="text-primary-500" />
                    <span>Basic Information</span>
                  </h3>
                </div>
                <Input label="Full Name" value={details?.full_name || ''} disabled />
                <Input label="Email" value={details?.email || ''} disabled />
                <Input label="Phone" value={details?.phone || ''} disabled />
                <Input label="Gender" value={details?.gender || ''} disabled />
                <Input label="Date of Birth" value={formatDate(details?.date_of_birth)} disabled />
                <Input label="Username" value={details?.username || ''} disabled />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center space-x-2">
                    <Phone size={18} className="text-primary-500" />
                    <span>Emergency Contact</span>
                  </h3>
                </div>
                <Input
                  label="Emergency Contact Name"
                  name="emergency_contact_name"
                  value={form.emergency_contact_name}
                  onChange={handleChange}
                  placeholder="Contact person name"
                />
                <Input
                  label="Emergency Contact Number"
                  name="emergency_contact"
                  value={form.emergency_contact}
                  onChange={handleChange}
                  placeholder="Phone number"
                />
                <div className="md:col-span-2">
                  <Input
                    label="Address"
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Full residential address"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* Professional Tab */}
          {activeTab === 'professional' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center space-x-2">
                    <Briefcase size={18} className="text-primary-500" />
                    <span>Professional Details</span>
                  </h3>
                </div>
                <Input
                  label="Employee ID"
                  value={details?.employee_id || ''}
                  disabled
                />
                <Input
                  label="Department"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="e.g. Computer Science"
                />
                <Input
                  label="Qualification"
                  name="qualification"
                  value={form.qualification}
                  onChange={handleChange}
                  placeholder="e.g. M.Sc Computer Science"
                />
                <Input
                  label="Specialization"
                  name="specialization"
                  value={form.specialization}
                  onChange={handleChange}
                  placeholder="e.g. Web Development, Data Science"
                />
                <Input
                  label="Experience (Years)"
                  name="experience_years"
                  type="number"
                  value={form.experience_years}
                  onChange={handleChange}
                  placeholder="Total years of experience"
                />
                <Input
                  label="Joining Date"
                  name="joining_date"
                  type="date"
                  value={form.joining_date}
                  onChange={handleChange}
                />
              </div>
            </motion.div>
          )}

          {/* Banking & Salary Tab */}
          {activeTab === 'banking' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              {/* Salary Breakdown Card */}
              <div className="bg-gradient-to-r from-primary-50 to-success-50 rounded-xl p-6 border border-primary-100">
                <h3 className="text-base font-bold text-gray-800 mb-4">💰 Salary Breakdown</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-lg p-4 text-center border border-gray-100">
                    <p className="text-xs text-gray-500">Base Salary</p>
                    <p className="text-xl font-bold text-gray-900 mt-1">
                      ₹{parseFloat(form.base_salary || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-4 text-center border border-gray-100">
                    <p className="text-xs text-gray-500">Allowances</p>
                    <p className="text-xl font-bold text-success-600 mt-1">
                      +₹{parseFloat(form.allowances || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-4 text-center border border-gray-100">
                    <p className="text-xs text-gray-500">Deductions</p>
                    <p className="text-xl font-bold text-danger-600 mt-1">
                      -₹{parseFloat(form.deductions || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="bg-primary-500 rounded-lg p-4 text-center">
                    <p className="text-xs text-primary-100">Net Salary</p>
                    <p className="text-xl font-bold text-white mt-1">
                      ₹{netSalary.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="md:col-span-3">
                  <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center space-x-2">
                    <CreditCard size={18} className="text-primary-500" />
                    <span>Salary Configuration</span>
                  </h3>
                </div>
                <Input
                  label="Base Salary (₹/month)"
                  name="base_salary"
                  type="number"
                  value={form.base_salary}
                  onChange={handleChange}
                  placeholder="e.g. 25000"
                />
                <Input
                  label="Allowances (₹/month)"
                  name="allowances"
                  type="number"
                  value={form.allowances}
                  onChange={handleChange}
                  placeholder="e.g. 5000"
                />
                <Input
                  label="Deductions (₹/month)"
                  name="deductions"
                  type="number"
                  value={form.deductions}
                  onChange={handleChange}
                  placeholder="e.g. 2000"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center space-x-2">
                    <Building size={18} className="text-primary-500" />
                    <span>Banking Details (Confidential)</span>
                  </h3>
                </div>
                <Input label="Bank Account Number" name="bank_account" value={form.bank_account} onChange={handleChange} placeholder="Account number" />
                <Input label="Bank Name" name="bank_name" value={form.bank_name} onChange={handleChange} placeholder="e.g. SBI, HDFC" />
                <Input label="PAN Number" name="pan_number" value={form.pan_number} onChange={handleChange} placeholder="ABCDE1234F" />
                <Input label="Aadhar Number" name="aadhar_number" value={form.aadhar_number} onChange={handleChange} placeholder="XXXX XXXX XXXX" />
              </div>
            </motion.div>
          )}

          {/* Batches Tab */}
          {activeTab === 'batches' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {batches.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen size={48} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">No batches assigned yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {batches.map((batch) => (
                    <div
                      key={batch.batch_id}
                      className="bg-gray-50 border border-gray-200 rounded-xl p-5 hover:border-primary-300 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-bold text-gray-900">{batch.batch_name}</h4>
                          <p className="text-sm text-gray-500">{batch.course_name}</p>
                        </div>
                        <Badge variant={
                          batch.status === 'ongoing' ? 'success' :
                          batch.status === 'upcoming' ? 'secondary' : 'dark'
                        }>
                          {batch.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center space-x-2 text-gray-600">
                          <Users size={14} className="text-primary-500" />
                          <span>{batch.student_count} Students</span>
                        </div>
                        <div className="flex items-center space-x-2 text-gray-600">
                          <span>⏰ {batch.timing || 'TBD'}</span>
                        </div>
                        <div className="text-gray-600 col-span-2">
                          📅 {formatDate(batch.start_date)} — {batch.end_date ? formatDate(batch.end_date) : 'Ongoing'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* Save Button at bottom */}
        {activeTab !== 'batches' && (
          <div className="px-6 pb-6 flex justify-end border-t border-gray-100 pt-4">
            <Button onClick={handleSave} loading={saving} icon={<Save size={18} />}>
              Save Changes
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

export default TeacherDetails;