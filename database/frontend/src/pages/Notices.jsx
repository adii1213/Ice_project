import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, Plus, Pin, Trash2, Edit, AlertTriangle,
  Info, DollarSign, Calendar, Star, Megaphone
} from 'lucide-react';
import { noticeService } from '../services/notices';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Textarea from '../components/common/Textarea';
import Badge from '../components/common/Badge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { formatDate } from '../utils/helpers';

const CATEGORIES = [
  { value: 'general',  label: 'General',  icon: Info,         color: 'blue',   bg: 'bg-blue-50   border-blue-200'   },
  { value: 'exam',     label: 'Exam',     icon: Star,         color: 'purple', bg: 'bg-purple-50 border-purple-200' },
  { value: 'fee',      label: 'Fee',      icon: DollarSign,   color: 'green',  bg: 'bg-green-50  border-green-200'  },
  { value: 'holiday',  label: 'Holiday',  icon: Calendar,     color: 'amber',  bg: 'bg-amber-50  border-amber-200'  },
  { value: 'event',    label: 'Event',    icon: Megaphone,    color: 'pink',   bg: 'bg-pink-50   border-pink-200'   },
  { value: 'urgent',   label: 'Urgent',   icon: AlertTriangle, color: 'red',   bg: 'bg-red-50    border-red-200'    },
];

const categoryInfo = (cat) =>
  CATEGORIES.find(c => c.value === cat) || CATEGORIES[0];

const emptyForm = {
  title: '', content: '', category: 'general',
  is_pinned: false, expiry_date: '',
};

const Notices = () => {
  const toast = useToast();

  const [notices,     setNotices]     = useState([]);
  const [filtered,    setFiltered]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [activeFilter,setActiveFilter]= useState('all');
  const [showForm,    setShowForm]    = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selected,    setSelected]    = useState(null);
  const [deleteId,    setDeleteId]    = useState(null);
  const [saving,      setSaving]      = useState(false);
  const [deleting,    setDeleting]    = useState(false);
  const [form,        setForm]        = useState(emptyForm);

  useEffect(() => { load(); }, []);

  useEffect(() => {
    setFiltered(
      activeFilter === 'all'
        ? notices
        : notices.filter(n => n.category === activeFilter)
    );
  }, [activeFilter, notices]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await noticeService.getAll();
      setNotices(res.data.notices || []);
    } catch {
      toast.error('Failed to load notices');
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setSelected(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (n) => {
    setSelected(n);
    setForm({
      title:       n.title,
      content:     n.content,
      category:    n.category,
      is_pinned:   n.is_pinned,
      expiry_date: n.expiry_date || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('Title and content are required');
      return;
    }
    try {
      setSaving(true);
      if (selected) {
        await noticeService.update(selected.notice_id, form);
        toast.success('Notice updated!');
      } else {
        await noticeService.create(form);
        toast.success('Notice posted!');
      }
      setShowForm(false);
      load();
    } catch {
      toast.error('Operation failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await noticeService.delete(deleteId);
      toast.success('Notice removed');
      setShowConfirm(false);
      load();
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const pinned   = filtered.filter(n => n.is_pinned);
  const unpinned = filtered.filter(n => !n.is_pinned);

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
            <Bell className="text-amber-600" size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Notice Board</h1>
            <p className="text-gray-500 text-sm">{notices.length} active notices</p>
          </div>
        </div>
        <Button icon={<Plus size={18} />} onClick={openAdd}>
          Post Notice
        </Button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveFilter('all')}
          className={`px-4 py-2 rounded-full text-sm font-semibold transition-all
            ${activeFilter === 'all'
              ? 'bg-primary-500 text-white shadow-md'
              : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-300'
            }`}
        >
          All ({notices.length})
        </button>
        {CATEGORIES.map(cat => {
          const count = notices.filter(n => n.category === cat.value).length;
          if (count === 0) return null;
          return (
            <button
              key={cat.value}
              onClick={() => setActiveFilter(cat.value)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all
                ${activeFilter === cat.value
                  ? `bg-${cat.color}-500 text-white shadow-md`
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
                }`}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Loading */}
      {loading && (
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      )}

      {/* Pinned Notices */}
      {!loading && pinned.length > 0 && (
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3
                        flex items-center gap-2">
            <Pin size={12} /> Pinned
          </p>
          <div className="grid gap-4">
            <AnimatePresence>
              {pinned.map((n, i) => (
                <NoticeCard
                  key={n.notice_id}
                  notice={n}
                  delay={i * 0.05}
                  onEdit={() => openEdit(n)}
                  onDelete={() => { setDeleteId(n.notice_id); setShowConfirm(true); }}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Regular Notices */}
      {!loading && (
        <div>
          {pinned.length > 0 && (
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
              Recent
            </p>
          )}
          <div className="grid gap-4">
            <AnimatePresence>
              {unpinned.map((n, i) => (
                <NoticeCard
                  key={n.notice_id}
                  notice={n}
                  delay={i * 0.05}
                  onEdit={() => openEdit(n)}
                  onDelete={() => { setDeleteId(n.notice_id); setShowConfirm(true); }}
                />
              ))}
            </AnimatePresence>
          </div>

          {filtered.length === 0 && !loading && (
            <div className="text-center py-16">
              <Bell size={48} className="mx-auto text-gray-200 mb-4" />
              <p className="text-gray-400 text-lg">No notices found</p>
              <button
                onClick={openAdd}
                className="mt-4 text-primary-500 font-semibold hover:underline"
              >
                Post the first notice →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Form Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={selected ? 'Edit Notice' : 'Post New Notice'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Title *"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder="Notice title..."
            required
          />

          <Select
            label="Category"
            value={form.category}
            onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
            options={CATEGORIES.map(c => ({ value: c.value, label: c.label }))}
          />

          <Textarea
            label="Content *"
            value={form.content}
            onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
            placeholder="Write your notice here..."
            rows={5}
            required
          />

          <Input
            label="Expiry Date (optional)"
            type="date"
            value={form.expiry_date}
            onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value }))}
          />

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_pinned}
              onChange={e => setForm(f => ({ ...f, is_pinned: e.target.checked }))}
              className="w-4 h-4 rounded text-primary-500"
            />
            <div>
              <p className="text-sm font-semibold text-gray-700">Pin this notice</p>
              <p className="text-xs text-gray-500">Pinned notices appear at the top</p>
            </div>
          </label>

          <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {selected ? 'Update Notice' : 'Post Notice'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Notice"
        message="Remove this notice from the board?"
      />
    </div>
  );
};


const NoticeCard = ({ notice, delay, onEdit, onDelete }) => {
  const [expanded, setExpanded] = useState(false);
  const cat    = categoryInfo(notice.category);
  const CatIcon = cat.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ delay }}
      className={`border-2 rounded-2xl p-5 transition-all hover:shadow-md
                  ${cat.bg} ${notice.is_pinned ? 'ring-2 ring-primary-200' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className={`w-9 h-9 rounded-xl bg-${cat.color}-100 flex items-center
                           justify-center flex-shrink-0`}>
            <CatIcon size={18} className={`text-${cat.color}-600`} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              {notice.is_pinned && (
                <Pin size={14} className="text-primary-500" />
              )}
              <h3 className="font-bold text-gray-900">{notice.title}</h3>
              <Badge variant={
                notice.category === 'urgent' ? 'danger' :
                notice.category === 'exam'   ? 'primary' :
                notice.category === 'fee'    ? 'success' : 'secondary'
              }>
                {cat.label}
              </Badge>
            </div>

            <p className={`text-sm text-gray-600 ${!expanded ? 'line-clamp-2' : ''}`}>
              {notice.content}
            </p>

            {notice.content.length > 120 && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="text-xs text-primary-500 hover:text-primary-700 mt-1 font-medium"
              >
                {expanded ? 'Show less ↑' : 'Read more ↓'}
              </button>
            )}

            <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
              <span>By {notice.created_by_name}</span>
              <span>{formatDate(notice.created_at)}</span>
              {notice.expiry_date && (
                <span className="text-amber-600">
                  Expires: {formatDate(notice.expiry_date)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-1 flex-shrink-0">
          <button
            onClick={onEdit}
            className="p-2 hover:bg-white rounded-lg transition-colors text-gray-500 hover:text-primary-500"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={onDelete}
            className="p-2 hover:bg-white rounded-lg transition-colors text-gray-500 hover:text-red-500"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default Notices;