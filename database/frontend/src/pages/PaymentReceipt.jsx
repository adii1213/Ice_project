import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Printer, Download } from 'lucide-react';
import { studentExtService } from '../services/students_extended';
import { settingsService } from '../services/settings';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/helpers';
import { useReactToPrint } from 'react-to-print';
import Loading from '../components/common/Loading';

const PaymentReceipt = () => {
  const { id }   = useParams();
  const navigate = useNavigate();
  const toast    = useToast();
  const printRef = useRef();

  const [receipt,  setReceipt]  = useState(null);
  const [settings, setSettings] = useState({});
  const [loading,  setLoading]  = useState(true);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    try {
      setLoading(true);
      const [rRes, sRes] = await Promise.all([
        studentExtService.getReceipt(id),
        settingsService.get(),
      ]);
      setReceipt(rRes.data.receipt);
      setSettings(sRes.data.settings || {});
    } catch {
      toast.error('Failed to load receipt');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    documentTitle: `Receipt_${id}`,
  });

  if (loading) return <Loading />;
  if (!receipt) return null;

  const instituteName    = settings.institute_name    || 'ICE Computer Institute';
  const instituteAddress = settings.institute_address || '';
  const institutePhone   = settings.institute_phone   || '';
  const receiptFooter    = settings.receipt_footer    || 'Thank you for your payment!';

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <ArrowLeft size={22} className="text-gray-600" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Payment Receipt</h1>
        </div>
        <button onClick={handlePrint}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600
                     text-white rounded-xl text-sm font-medium">
          <Printer size={16} /> Print Receipt
        </button>
      </div>

      {/* Receipt */}
      <motion.div
        ref={printRef}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 p-8 text-white text-center">
          <h2 className="text-2xl font-bold">{instituteName}</h2>
          {instituteAddress && <p className="text-primary-200 text-sm mt-1">{instituteAddress}</p>}
          {institutePhone   && <p className="text-primary-200 text-sm">{institutePhone}</p>}
          <div className="mt-4 bg-white/20 inline-block px-6 py-2 rounded-full">
            <p className="font-bold tracking-widest">PAYMENT RECEIPT</p>
          </div>
        </div>

        {/* Receipt Meta */}
        <div className="bg-gray-50 px-8 py-4 flex justify-between text-sm">
          <div>
            <p className="text-gray-500">Receipt No.</p>
            <p className="font-bold text-gray-900">RCP-{String(receipt.payment_id).padStart(6, '0')}</p>
          </div>
          <div className="text-right">
            <p className="text-gray-500">Payment Date</p>
            <p className="font-bold text-gray-900">{formatDate(receipt.payment_date)}</p>
          </div>
        </div>

        {/* Student Info */}
        <div className="px-8 py-6 border-b border-dashed border-gray-200">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
            Student Details
          </h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              { label: 'Student Name',  value: receipt.student_name  },
              { label: 'Email',         value: receipt.student_email  },
              { label: 'Phone',         value: receipt.student_phone || '—' },
              { label: 'Course',        value: receipt.course_name   },
              { label: 'Batch',         value: receipt.batch_name    },
            ].map((item, i) => (
              <div key={i}>
                <p className="text-gray-500">{item.label}</p>
                <p className="font-semibold text-gray-900">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Details */}
        <div className="px-8 py-6 border-b border-dashed border-gray-200">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
            Payment Details
          </h3>
          <div className="grid grid-cols-2 gap-4 text-sm mb-6">
            {[
              { label: 'Payment Method',  value: receipt.payment_method?.toUpperCase() },
              { label: 'Transaction ID',  value: receipt.transaction_id || '—' },
              { label: 'Received By',     value: receipt.received_by },
            ].map((item, i) => (
              <div key={i}>
                <p className="text-gray-500">{item.label}</p>
                <p className="font-semibold text-gray-900">{item.value}</p>
              </div>
            ))}
          </div>

          {/* Amount Table */}
          <div className="bg-gray-50 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-4 py-3 text-left text-gray-600">Description</th>
                  <th className="px-4 py-3 text-right text-gray-600">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-3 text-gray-800">
                    Course Fee — {receipt.course_name}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-800">
                    ₹{Number(receipt.total_fee).toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-3 text-green-700 font-medium">Amount Paid (This Receipt)</td>
                  <td className="px-4 py-3 text-right font-bold text-green-700">
                    ₹{Number(receipt.amount).toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-gray-500">Balance Remaining</td>
                  <td className={`px-4 py-3 text-right font-semibold ${
                    receipt.balance > 0 ? 'text-red-500' : 'text-green-600'
                  }`}>
                    ₹{Number(receipt.balance).toLocaleString('en-IN')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Big Amount */}
          <div className="mt-4 bg-primary-50 border-2 border-primary-200
                          rounded-xl p-4 text-center">
            <p className="text-gray-500 text-sm">Amount Received</p>
            <p className="text-4xl font-bold text-primary-600 mt-1">
              ₹{Number(receipt.amount).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-6 text-center">
          {receipt.remarks && (
            <p className="text-sm text-gray-500 italic mb-3">"{receipt.remarks}"</p>
          )}
          <p className="text-sm text-gray-500">{receiptFooter}</p>
          <div className="mt-4 border-t border-gray-200 pt-4">
            <p className="text-xs text-gray-400">
              This is a computer-generated receipt and does not require a signature.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default PaymentReceipt;