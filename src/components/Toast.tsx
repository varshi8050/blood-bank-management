import { useEffect, useState } from 'react';

interface ToastData {
  message: string;
  type: 'success' | 'error' | 'info';
}

interface Props {
  toast: ToastData | null;
  onClose: () => void;
}

export default function Toast({ toast, onClose }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (toast) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(onClose, 300);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [toast, onClose]);

  if (!toast) return null;

  const icons = {
    success: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    error: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="12" cy="12" r="10" />
        <line x1="15" y1="9" x2="9" y2="15" strokeLinecap="round" />
        <line x1="9" y1="9" x2="15" y2="15" strokeLinecap="round" />
      </svg>
    ),
    info: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" strokeLinecap="round" />
        <line x1="12" y1="16" x2="12.01" y2="16" strokeLinecap="round" />
      </svg>
    ),
  };

  const colors = {
    success: { bg: '#F0FDF4', border: '#86EFAC', text: '#166534', icon: '#16A34A' },
    error:   { bg: '#FFF1F2', border: '#FDA4AF', text: '#9F1239', icon: '#C41E3A' },
    info:    { bg: '#EFF6FF', border: '#93C5FD', text: '#1E40AF', icon: '#2563EB' },
  };

  const c = colors[toast.type];

  return (
    <div
      className="fixed bottom-6 right-6 z-[9998] flex items-start gap-3 px-5 py-4 rounded-2xl max-w-sm shadow-lg"
      style={{
        background: c.bg,
        border: `1px solid ${c.border}`,
        animation: visible ? 'toastSlideIn 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards' : 'toastSlideOut 0.3s ease-in forwards',
        minWidth: 280,
      }}
    >
      <div style={{ color: c.icon, flexShrink: 0, marginTop: 1 }}>
        {icons[toast.type]}
      </div>
      <p className="text-sm font-medium leading-snug" style={{ color: c.text }}>
        {toast.message}
      </p>
      <button
        onClick={() => { setVisible(false); setTimeout(onClose, 300); }}
        className="ml-auto -mr-1 -mt-0.5 w-6 h-6 flex items-center justify-center rounded-lg opacity-50 hover:opacity-100 transition-opacity"
        style={{ color: c.text }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="18" y1="6" x2="6" y2="18" strokeLinecap="round" />
          <line x1="6" y1="6" x2="18" y2="18" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
