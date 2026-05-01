import React, { createContext, useContext } from 'react';
import toast, { Toaster } from 'react-hot-toast';

const ToastContext = createContext(null);

const toastStyle = (bg) => ({
  style: {
    background: bg,
    color: '#fff',
    fontWeight: '500',
    borderRadius: '10px',
    padding: '12px 20px',
    fontSize: '14px',
  },
});

export const ToastProvider = ({ children }) => {
  const showToast = {
    success: (msg) => toast.success(msg, {
      duration: 3000,
      ...toastStyle('#06D6A0'),
      iconTheme: { primary: '#fff', secondary: '#06D6A0' },
    }),
    error: (msg) => toast.error(msg, {
      duration: 4000,
      ...toastStyle('#EF476F'),
      iconTheme: { primary: '#fff', secondary: '#EF476F' },
    }),
    warning: (msg) => toast(msg, {
      duration: 3500,
      icon: '⚠️',
      ...toastStyle('#FFB703'),
    }),
    info: (msg) => toast(msg, {
      duration: 3000,
      icon: 'ℹ️',
      ...toastStyle('#4361EE'),
    }),
    loading: (msg) => toast.loading(msg, {
      style: {
        background: '#fff',
        color: '#1F2937',
        borderRadius: '10px',
        padding: '12px 20px',
      },
    }),
    dismiss: (id) => toast.dismiss(id),
  };

  return (
    <ToastContext.Provider value={showToast}>
      <Toaster
        position="top-right"
        toastOptions={{ duration: 3000 }}
      />
      {children}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
};