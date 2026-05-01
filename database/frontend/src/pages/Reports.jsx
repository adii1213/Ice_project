import React, { useState, useEffect } from 'react';
import { BarChart3, Plus, Award, CheckCircle, Search } from 'lucide-react';
import { examService } from '../services/exams';
import { certificateService } from '../services/certificates';
import { batchService } from '../services/batches';
import { courseService } from '../services/courses';
import { studentService } from '../services/students';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import Select from '../components/common/Select';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Tabs from '../components/common/Tabs';
import { formatDate } from '../utils/helpers';
import { GRADES } from '../utils/constants';

const gradeColor = { 'A+': 'success', A: 'success', 'B+': 'secondary', B: 'secondary', C: 'warning', D: 'warning', F: 'danger' };

const Reports = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('exams');

  const [exams, setExams] = useState([]);
  const [certs, setCerts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [showExamForm, setShowExamForm] = useState(false);
  const [showResultForm, setShowResultForm] = useState(false);
  const [showCertForm, setShowCertForm] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);
  const [examStudents, setExamStudents] = useState([]);
  const [resultMap, setResultMap] = useState({});
  const [examResults, setExamResults] = useState([]);
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [verifyCertNum, setVerifyCertNum] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyLoading, setVerifyLoading] = useState(false);

  const [formLoading, setFormLoading] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const emptyExam = { batch_id: '', exam_name: '', exam_date: today, total_marks: '100', passing_marks: '40', duration_minutes: '60' };
  const [examForm, setExamForm] = useState(emptyExam);
  const [examErrors, setExamErrors] = useState({});

  const emptyCert = { student_id: '', course_id: '', grade: 'A', issue_date: today };
  const [certForm, setCertForm] = useState(emptyCert);
  const [certLoading, setCertLoading] = useState(false);
  const [issuedCertNum, setIssuedCertNum] = useState('');

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [eRes, cRes, bRes, coRes, sRes] = await Promise.all([
        examService.getAll(),
        certificateService.getAll(),
        batchService.getAll(),
        courseService.getAll(),
        studentService.getAll(),
      ]);
      setExams(eRes.data.exams);
      setCerts(cRes.data.certificates);
      setBatches(bRes.data.batches);
      setCourses(coRes.data.courses);
      setStudents(sRes.data.users);
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleExamChange = (e) => {
    const { name, value } = e.target;
    setExamForm(f => ({ ...f, [name]: value }));
    if (examErrors[name]) setExamErrors(er => ({ ...er, [name]: '' }));
  };

  const submitExam = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!examForm.batch_id) errs.batch_id = 'Batch required';
    if (!examForm.exam_name.trim()) errs.exam_name = 'Exam name required';
    if (!examForm.exam_date) errs.exam_date = 'Date required';
    setExamErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      setFormLoading(true);
      await examService.create({
        ...examForm,
        batch_id: parseInt(examForm.batch_id),
        total_marks: parseInt(examForm.total_marks),
        passing_marks: parseInt(examForm.passing_marks),
        duration_minutes: parseInt(examForm.duration_minutes),
      });
      toast.success('Exam created!');
      setShowExamForm(false);
      setExamForm(emptyExam);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setFormLoading(false);
    }
  };

  const openResultEntry = async (exam) => {
    setSelectedExam(exam);
    try {
      const res = await batchService.getStudents(exam.batch_id);
      const active = res.data.students.filter(s => s.status === 'active');
      setExamStudents(active);
      const map = {};
      active.forEach(s => { map[s.user_id] = { marks: '', remarks: '' }; });
      setResultMap(map);
      setShowResultForm(true);
    } catch {
      toast.error('Failed to load students');
    }
  };

  const submitResults = async () => {
    try {
      setFormLoading(true);
      const results = examStudents.map(s => ({
        student_id: s.user_id,
        marks_obtained: parseFloat(resultMap[s.user_id]?.marks || 0),
        remarks: resultMap[s.user_id]?.remarks || '',
      }));
      await examService.addResults(selectedExam.exam_id, {
        total_marks: selectedExam.total_marks,
        results,
      });
      toast.success('Results saved!');
      setShowResultForm(false);
    } catch {
      toast.error('Failed to save results');
    } finally {
      setFormLoading(false);
    }
  };

  const viewResults = async (exam) => {
    try {
      const res = await examService.getResults(exam.exam_id);
      setExamResults(res.data.results);
      setSelectedExam(exam);
      setShowResultsModal(true);
    } catch {
      toast.error('Failed to load results');
    }
  };

  const submitCert = async (e) => {
    e.preventDefault();
    if (!certForm.student_id || !certForm.course_id) { toast.error('Fill all fields'); return; }
    try {
      setCertLoading(true);
      const res = await certificateService.issue(certForm);
      setIssuedCertNum(res.data.certificate_number);
      toast.success(`Certificate issued: ${res.data.certificate_number}`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to issue');
    } finally {
      setCertLoading(false);
    }
  };

  const verifyCertificate = async () => {
    if (!verifyCertNum.trim()) { toast.warning('Enter certificate number'); return; }
    try {
      setVerifyLoading(true);
      setVerifyResult(null);
      const res = await certificateService.verify(verifyCertNum.trim());
      setVerifyResult({ valid: true, data: res.data.certificate });
    } catch {
      setVerifyResult({ valid: false });
    } finally {
      setVerifyLoading(false);
    }
  };

  const tabs = [
    { id: 'exams', label: 'Exams', icon: '📝', count: exams.length },
    { id: 'certificates', label: 'Certificates', icon: '🏆', count: certs.length },
    { id: 'verify', label: 'Verify Certificate', icon: '🔍' },
  ];

  const examColumns = [
    { header: 'Exam Name', accessor: 'exam_name', sortable: true, render: (r) => <span className="font-semibold">{r.exam_name}</span> },
    { header: 'Batch', accessor: 'batch_name' },
    { header: 'Course', accessor: 'course_name' },
    { header: 'Date', accessor: 'exam_date', sortable: true, render: (r) => formatDate(r.exam_date) },
    { header: 'Total Marks', accessor: 'total_marks' },
    { header: 'Pass Marks', accessor: 'passing_marks' },
    { header: 'Duration', render: (r) => r.duration_minutes ? `${r.duration_minutes} min` : '-' },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex space-x-2">
          <Button size="sm" variant="primary" onClick={() => openResultEntry(row)}>Enter Results</Button>
          <Button size="sm" variant="outline" onClick={() => viewResults(row)}>View Results</Button>
        </div>
      ),
    },
  ];

  const certColumns = [
    { header: 'Certificate #', accessor: 'certificate_number', render: (r) => <span className="font-mono font-bold text-primary-600">{r.certificate_number}</span> },
    { header: 'Student', accessor: 'student_name', render: (r) => <span className="font-semibold">{r.student_name}</span> },
    { header: 'Course', accessor: 'course_name' },
    { header: 'Grade', render: (r) => <Badge variant={gradeColor[r.grade] || 'dark'}>{r.grade}</Badge> },
    { header: 'Issue Date', accessor: 'issue_date', sortable: true, render: (r) => formatDate(r.issue_date) },
  ];

  const resultColumns = [
    { header: 'Student', accessor: 'student_name', render: (r) => <span className="font-semibold">{r.student_name}</span> },
    { header: 'Marks', render: (r) => `${r.marks_obtained} / ${r.total_marks}` },
    {
      header: 'Percentage',
      render: (r) => {
        const pct = ((r.marks_obtained / r.total_marks) * 100).toFixed(1);
        return (
          <div className="flex items-center space-x-2">
            <div className="w-16 bg-gray-200 rounded-full h-2">
              <div className={`h-2 rounded-full ${parseFloat(pct) >= 40 ? 'bg-success-500' : 'bg-danger-500'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
            <span className="font-medium text-sm">{pct}%</span>
          </div>
        );
      },
    },
    { header: 'Grade', render: (r) => <Badge variant={gradeColor[r.grade] || 'dark'}>{r.grade}</Badge> },
    { header: 'Status', render: (r) => <Badge variant={r.marks_obtained >= r.passing_marks ? 'success' : 'danger'}>{r.marks_obtained >= r.passing_marks ? 'Pass' : 'Fail'}</Badge> },
    { header: 'Remarks', accessor: 'remarks', render: (r) => r.remarks || '-' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
          <BarChart3 className="text-primary-600" size={26} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Certificates</h1>
          <p className="text-gray-500 text-sm">Manage exams, results, and certificates</p>
        </div>
      </div>

      <Card padding={false}>
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
          <div className="flex space-x-3">
            {activeTab === 'exams' && (
              <Button icon={<Plus size={18} />} onClick={() => { setExamForm(emptyExam); setExamErrors({}); setShowExamForm(true); }}>
                Create Exam
              </Button>
            )}
            {activeTab === 'certificates' && (
              <Button icon={<Award size={18} />} variant="warning" onClick={() => { setCertForm(emptyCert); setIssuedCertNum(''); setShowCertForm(true); }}>
                Issue Certificate
              </Button>
            )}
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'exams' && (
            <DataTable columns={examColumns} data={exams} loading={loading} emptyIcon="📝" emptyTitle="No Exams Created" />
          )}

          {activeTab === 'certificates' && (
            <DataTable columns={certColumns} data={certs} loading={loading} emptyIcon="🏆" emptyTitle="No Certificates Issued" />
          )}

          {activeTab === 'verify' && (
            <div className="max-w-2xl mx-auto py-8">
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="text-primary-500" size={36} />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">Verify Certificate</h2>
                <p className="text-gray-500 mt-2">Enter a certificate number to verify its authenticity</p>
              </div>

              <div className="flex space-x-3">
                <Input
                  placeholder="Enter certificate number (e.g. ICE/2024/123456)"
                  value={verifyCertNum}
                  onChange={(e) => { setVerifyCertNum(e.target.value); setVerifyResult(null); }}
                  className="flex-1"
                />
                <Button onClick={verifyCertificate} loading={verifyLoading} icon={<Search size={18} />}>
                  Verify
                </Button>
              </div>

              {verifyResult && (
                <div className={`mt-6 p-6 rounded-2xl border-2 ${verifyResult.valid ? 'bg-success-50 border-success-200' : 'bg-danger-50 border-danger-200'}`}>
                  {verifyResult.valid ? (
                    <div>
                      <div className="flex items-center space-x-3 mb-4">
                        <CheckCircle className="text-success-600" size={32} />
                        <div>
                          <h3 className="text-xl font-bold text-success-800">Certificate is VALID ✅</h3>
                          <p className="text-success-600 text-sm">This certificate is authentic and issued by ICE Computer Institute</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mt-4 p-4 bg-white rounded-xl">
                        <div><p className="text-xs text-gray-500">Student Name</p><p className="font-bold text-gray-900">{verifyResult.data.student_name}</p></div>
                        <div><p className="text-xs text-gray-500">Course</p><p className="font-bold text-gray-900">{verifyResult.data.course_name}</p></div>
                        <div><p className="text-xs text-gray-500">Grade</p><p className="font-bold text-gray-900">{verifyResult.data.grade}</p></div>
                        <div><p className="text-xs text-gray-500">Issue Date</p><p className="font-bold text-gray-900">{formatDate(verifyResult.data.issue_date)}</p></div>
                        <div className="col-span-2"><p className="text-xs text-gray-500">Certificate Number</p><p className="font-mono font-bold text-primary-600">{verifyResult.data.certificate_number}</p></div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-3">
                      <div className="text-danger-600 text-3xl">❌</div>
                      <div>
                        <h3 className="text-xl font-bold text-danger-800">Certificate NOT Found</h3>
                        <p className="text-danger-600 text-sm">This certificate number is invalid or does not exist</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Exam Form Modal */}
      <Modal isOpen={showExamForm} onClose={() => setShowExamForm(false)} title="Create New Exam" size="md">
        <form onSubmit={submitExam} className="space-y-4">
          <Select label="Batch" name="batch_id" value={examForm.batch_id} onChange={handleExamChange}
            options={batches.map(b => ({ value: b.batch_id, label: `${b.batch_name} (${b.course_name})` }))}
            error={examErrors.batch_id} placeholder="Select batch" required />
          <Input label="Exam Name" name="exam_name" value={examForm.exam_name} onChange={handleExamChange}
            error={examErrors.exam_name} placeholder="e.g. Mid-Term Examination" required />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Exam Date" name="exam_date" type="date" value={examForm.exam_date}
              onChange={handleExamChange} error={examErrors.exam_date} required />
            <Input label="Duration (min)" name="duration_minutes" type="number" value={examForm.duration_minutes}
              onChange={handleExamChange} />
            <Input label="Total Marks" name="total_marks" type="number" value={examForm.total_marks}
              onChange={handleExamChange} required />
            <Input label="Passing Marks" name="passing_marks" type="number" value={examForm.passing_marks}
              onChange={handleExamChange} required />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowExamForm(false)}>Cancel</Button>
            <Button type="submit" loading={formLoading}>Create Exam</Button>
          </div>
        </form>
      </Modal>

      {/* Result Entry Modal */}
      <Modal isOpen={showResultForm} onClose={() => setShowResultForm(false)} title={`Enter Results – ${selectedExam?.exam_name}`} size="lg">
        <div className="mb-4 p-3 bg-primary-50 rounded-lg text-sm text-primary-700 font-medium">
          Total Marks: {selectedExam?.total_marks} | Passing Marks: {selectedExam?.passing_marks}
        </div>
        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
          {examStudents.map((student) => (
            <div key={student.user_id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 bg-primary-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                  {student.full_name.charAt(0)}
                </div>
                <span className="font-semibold text-gray-800">{student.full_name}</span>
              </div>
              <div className="flex space-x-3">
                <input
                  type="number"
                  placeholder="Marks"
                  min="0"
                  max={selectedExam?.total_marks}
                  value={resultMap[student.user_id]?.marks || ''}
                  onChange={(e) => setResultMap(prev => ({ ...prev, [student.user_id]: { ...prev[student.user_id], marks: e.target.value } }))}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
                <input
                  type="text"
                  placeholder="Remarks (optional)"
                  value={resultMap[student.user_id]?.remarks || ''}
                  onChange={(e) => setResultMap(prev => ({ ...prev, [student.user_id]: { ...prev[student.user_id], remarks: e.target.value } }))}
                  className="w-36 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 mt-4">
          <Button type="button" variant="outline" onClick={() => setShowResultForm(false)}>Cancel</Button>
          <Button onClick={submitResults} loading={formLoading} icon={<CheckCircle size={18} />}>Save Results</Button>
        </div>
      </Modal>

      {/* View Results Modal */}
      <Modal isOpen={showResultsModal} onClose={() => setShowResultsModal(false)} title={`Results – ${selectedExam?.exam_name}`} size="xl">
        <DataTable columns={resultColumns} data={examResults} emptyIcon="📊" emptyTitle="No Results Entered" />
      </Modal>

      {/* Certificate Issue Modal */}
      <Modal isOpen={showCertForm} onClose={() => setShowCertForm(false)} title="Issue Certificate" size="md">
        {issuedCertNum ? (
          <div className="text-center py-6">
            <div className="w-20 h-20 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Award className="text-success-500" size={40} />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Certificate Issued! 🎉</h3>
            <div className="bg-primary-50 border-2 border-primary-200 rounded-xl p-4 mt-4">
              <p className="text-sm text-primary-600 mb-1">Certificate Number</p>
              <p className="text-2xl font-mono font-bold text-primary-700">{issuedCertNum}</p>
            </div>
            <Button className="mt-6" variant="outline" onClick={() => { setShowCertForm(false); setIssuedCertNum(''); }}>Close</Button>
          </div>
        ) : (
          <form onSubmit={submitCert} className="space-y-4">
            <Select label="Student" name="student_id" value={certForm.student_id}
              onChange={(e) => setCertForm(f => ({ ...f, student_id: e.target.value }))}
              options={students.filter(s => s.is_active).map(s => ({ value: s.user_id, label: s.full_name }))}
              placeholder="Select student" required />
            <Select label="Course" name="course_id" value={certForm.course_id}
              onChange={(e) => setCertForm(f => ({ ...f, course_id: e.target.value }))}
              options={courses.map(c => ({ value: c.course_id, label: c.course_name }))}
              placeholder="Select course" required />
            <div className="grid grid-cols-2 gap-4">
              <Select label="Grade" name="grade" value={certForm.grade}
                onChange={(e) => setCertForm(f => ({ ...f, grade: e.target.value }))}
                options={GRADES.map(g => ({ value: g, label: g }))} required />
              <Input label="Issue Date" name="issue_date" type="date" value={certForm.issue_date}
                onChange={(e) => setCertForm(f => ({ ...f, issue_date: e.target.value }))} />
            </div>
            <div className="flex justify-end space-x-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowCertForm(false)}>Cancel</Button>
              <Button type="submit" loading={certLoading} variant="warning" icon={<Award size={18} />}>Issue Certificate</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default Reports;