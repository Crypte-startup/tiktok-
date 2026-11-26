import React, { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  AlertTriangle, 
  CheckCircle, 
  X, 
  Info, 
  XCircle,
  Copy,
  Terminal,
  Activity
} from "lucide-react";

export interface ModalConfig {
  type: "success" | "error" | "info" | "warning";
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}

export interface ToastConfig {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

interface NotificationSystemProps {
  modal: ModalConfig | null;
  onCloseModal: () => void;
  toasts: ToastConfig[];
  onRemoveToast: (id: string) => void;
}

export function NotificationSystem({ 
  modal, 
  onCloseModal, 
  toasts, 
  onRemoveToast 
}: NotificationSystemProps) {
  
  // Close modal on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modal) {
        if (modal.onCancel) {
          modal.onCancel();
        } else {
          onCloseModal();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modal, onCloseModal]);

  const getIcon = (type: ModalConfig["type"]) => {
    switch (type) {
      case "success":
        return <CheckCircle className="w-6 h-6 text-emerald-400" />;
      case "error":
        return <XCircle className="w-6 h-6 text-rose-500" />;
      case "info":
        return <Info className="w-6 h-6 text-cyan-400" />;
      case "warning":
        return <AlertTriangle className="w-6 h-6 text-amber-500" />;
    }
  };

  const getBorderColor = (type: ModalConfig["type"]) => {
    switch (type) {
      case "success":
        return "border-emerald-500/20";
      case "error":
        return "border-rose-500/20";
      case "info":
        return "border-cyan-500/20";
      case "warning":
        return "border-amber-500/20";
    }
  };

  return (
    <>
      {/* 1. ANIMATED DIALOG SHADCN MODAL */}
      <AnimatePresence>
        {modal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (modal.onCancel) {
                  modal.onCancel();
                } else {
                  onCloseModal();
                }
              }}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
              className={`relative bg-slate-900 border ${getBorderColor(modal.type)} rounded-3xl max-w-md w-full overflow-hidden shadow-2xl p-6 flex flex-col gap-4 z-10`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-2.5 rounded-full bg-slate-950 border ${getBorderColor(modal.type)} shrink-0`}>
                  {getIcon(modal.type)}
                </div>
                <div className="flex-1 space-y-1">
                  <h3 className="text-base font-black text-white tracking-tight uppercase">
                    {modal.title}
                  </h3>
                  <div className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap font-sans">
                    {modal.message}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 justify-end border-t border-slate-800/60 pt-4 mt-2">
                {modal.onCancel && (
                  <button
                    type="button"
                    onClick={() => {
                      modal.onCancel?.();
                    }}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer select-none"
                  >
                    {modal.cancelLabel || "Annuler"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (modal.onConfirm) {
                      modal.onConfirm();
                    } else {
                      onCloseModal();
                    }
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer select-none flex items-center gap-1 shadow-lg ${
                    modal.type === "error"
                      ? "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/20"
                      : modal.type === "success"
                      ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/20"
                      : modal.type === "warning"
                      ? "bg-amber-600 hover:bg-amber-500 text-white shadow-amber-950/20"
                      : "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/20"
                  }`}
                >
                  {modal.confirmLabel || "OK"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. SLICK FLOATING TOASTS ON BOTTOM RIGHT */}
      <div className="fixed bottom-6 right-6 z-[110] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="pointer-events-auto bg-slate-900/95 backdrop-blur-md border border-slate-800/80 p-3.5 rounded-2xl shadow-xl flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                {toast.type === "success" && <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />}
                {toast.type === "error" && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                {toast.type === "info" && <Info className="w-4 h-4 text-cyan-400 shrink-0" />}
                <p className="text-[11px] font-sans font-medium text-slate-200 leading-normal">
                  {toast.message}
                </p>
              </div>
              <button
                onClick={() => onRemoveToast(toast.id)}
                className="text-slate-500 hover:text-slate-300 p-0.5 rounded transition-colors shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
