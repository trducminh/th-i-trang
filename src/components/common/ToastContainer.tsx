import React from "react";
import { useStore } from "../../context/StoreContext";

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[120] flex flex-col items-center gap-2 pointer-events-none px-4 w-full max-w-md">
      {toasts.map((toast) => {
        const iconMap = {
          success: { icon: "check_circle", color: "text-[#10b981]" },
          error: { icon: "error", color: "text-error" },
          warning: { icon: "warning", color: "text-secondary" },
          info: { icon: "info", color: "text-primary" },
        };
        const { icon, color } = iconMap[toast.type];

        return (
          <div
            key={toast.id}
            className="px-4 py-2.5 rounded-lg bg-surface-container-lowest shadow-xl border border-outline-variant/30 flex items-center gap-2.5 pointer-events-auto transition-all"
          >
            <span className={`material-symbols-outlined ${color} text-[19px]`}>
              {icon}
            </span>
            <span className="font-body-sm text-body-sm text-on-surface font-medium flex-1">
              {toast.message}
            </span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-outline hover:text-on-surface ml-1"
              aria-label="Đóng thông báo"
            >
              <span className="material-symbols-outlined text-[16px]">
                close
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
