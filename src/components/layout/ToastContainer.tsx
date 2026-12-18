import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { useEmergency } from '../../context/EmergencyContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useEmergency();

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-80 sm:w-96 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => {
          const icon =
            toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-[#20D6A0]" />
            ) : toast.type === 'error' ? (
              <XCircle className="h-4 w-4 text-[#FF3B5C]" />
            ) : toast.type === 'warning' ? (
              <AlertTriangle className="h-4 w-4 text-[#FFB020]" />
            ) : (
              <Info className="h-4 w-4 text-[#00E5FF]" />
            );

          const border =
            toast.type === 'success'
              ? 'border-[#20D6A0]/40'
              : toast.type === 'error'
                ? 'border-[#FF3B5C]/40'
                : toast.type === 'warning'
                  ? 'border-[#FFB020]/40'
                  : 'border-[#00E5FF]/40';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className={`pointer-events-auto rounded-xl border ${border} bg-[#151E2F]/95 backdrop-blur-md p-3.5 shadow-2xl flex items-start gap-3`}
            >
              <div className="mt-0.5 shrink-0">{icon}</div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-[#F4F7FC]">{toast.title}</div>
                {toast.description && (
                  <div className="mt-0.5 text-[11px] text-[#9AA8BD] leading-snug">
                    {toast.description}
                  </div>
                )}
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="text-[#9AA8BD] hover:text-white shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
