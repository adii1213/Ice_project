import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import QRCode from 'react-qr-code';
import { studentExtService } from '../services/students_extended';
import { settingsService } from '../services/settings';
import { useToast } from '../context/ToastContext';
import { formatDate, getInitials } from '../utils/helpers';
import html2canvas from 'html2canvas';
import { useReactToPrint } from 'react-to-print';
import Loading from '../components/common/Loading';

const StudentIDCard = () => {
  const { id }   = useParams();
  const navigate = useNavigate();
  const toast    = useToast();
  const cardRef  = useRef();

  const [profile,   setProfile]   = useState(null);
  const [settings,  setSettings]  = useState({});
  const [loading,   setLoading]   = useState(true);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    try {
      setLoading(true);
      const [pRes, sRes] = await Promise.all([
        studentExtService.getProfile(id),
        settingsService.get(),
      ]);
      setProfile(pRes.data);
      setSettings(sRes.data.settings || {});
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 3, useCORS: true, backgroundColor: null
      });
      const link = document.createElement('a');
      link.download = `ID_Card_${profile.student.full_name}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      toast.success('ID Card downloaded!');
    } catch {
      toast.error('Download failed');
    }
  };

  const handlePrint = useReactToPrint({
    content: () => cardRef.current,
    documentTitle: `ID_Card_${profile?.student?.full_name}`,
  });

  if (loading) return <Loading />;
  if (!profile) return null;

  const { student, enrollments } = profile;
  const activeEnrollment = enrollments.find(e => e.batch_status === 'ongoing') || enrollments[0];
  const instituteName    = settings.institute_name   || 'ICE Computer Institute';
  const instituteAddress = settings.institute_address || '';
  const institutePhone   = settings.institute_phone   || '';

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <ArrowLeft size={22} className="text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Student ID Card</h1>
            <p className="text-sm text-gray-500">Preview and download</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200
                       text-gray-700 rounded-xl text-sm font-medium">
            <Printer size={16} /> Print
          </button>
          <button onClick={handleDownload}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600
                       text-white rounded-xl text-sm font-medium">
            <Download size={16} /> Download PNG
          </button>
        </div>
      </div>

      {/* ID Card Preview */}
      <div className="flex justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring' }}
        >
          {/* Front Card */}
          <div
            ref={cardRef}
            className="relative overflow-hidden bg-white"
            style={{
              width: '340px',
              height: '210px',
              borderRadius: '16px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
              border: '1px solid #e5e7eb',
            }}
          >
            {/* Header strip */}
            <div className="absolute top-0 left-0 right-0 h-14 bg-gradient-to-r
                            from-primary-700 to-primary-900 flex items-center px-4 gap-3">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center
                              text-primary-700 font-bold text-sm">
                ICE
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-bold text-xs truncate">{instituteName}</p>
                <p className="text-primary-300 text-xs truncate">{instituteAddress}</p>
              </div>
            </div>

            {/* Decorative circle */}
            <div className="absolute top-5 right-2 w-32 h-32 rounded-full
                            bg-primary-100 opacity-40" />

            {/* Body */}
            <div className="absolute top-14 left-0 right-0 bottom-0 flex p-3 gap-3">
              {/* Avatar */}
              <div className="flex flex-col items-center gap-2">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br
                                from-primary-500 to-primary-700
                                flex items-center justify-center
                                text-white font-bold text-xl
                                border-2 border-primary-200">
                  {getInitials(student.full_name)}
                </div>
                <div className="bg-primary-50 border border-primary-200
                                rounded-lg px-2 py-0.5 text-center">
                  <p className="text-primary-700 text-xs font-bold">STUDENT</p>
                </div>
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0 space-y-1">
                <p className="font-bold text-gray-900 text-sm leading-tight truncate">
                  {student.full_name}
                </p>

                {activeEnrollment && (
                  <p className="text-xs text-primary-600 font-medium truncate">
                    {activeEnrollment.course_name}
                  </p>
                )}

                <div className="space-y-0.5 text-xs text-gray-500">
                  {student.phone && <p>📞 {student.phone}</p>}
                  <p>✉️ {student.email}</p>
                  <p>📅 DOB: {formatDate(student.date_of_birth)}</p>
                  <p>🎫 ID: STU-{String(student.user_id).padStart(4, '0')}</p>
                </div>
              </div>

              {/* QR Code */}
              <div className="flex flex-col items-center gap-1">
                <div className="p-1 bg-white border border-gray-200 rounded-lg">
                  <QRCode
                    value={`ICE-STUDENT-${student.user_id}-${student.full_name}`}
                    size={64}
                    level="M"
                  />
                </div>
                <p className="text-gray-400 text-xs">Scan to verify</p>
              </div>
            </div>

            {/* Footer strip */}
            <div className="absolute bottom-0 left-0 right-0 h-6
                            bg-gradient-to-r from-primary-700 to-primary-900
                            flex items-center justify-center">
              <p className="text-primary-200 text-xs">
                {institutePhone && `📞 ${institutePhone}`}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default StudentIDCard;