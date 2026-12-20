import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg' | 'full';
  children: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  sheetOnMobile?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  size = 'md',
  children,
  headerActions,
  footer,
  sheetOnMobile = true,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const sizeClass =
    size === 'sm'
      ? 'md:max-w-md'
      : size === 'lg'
        ? 'md:max-w-3xl'
        : size === 'full'
          ? 'md:max-w-5xl'
          : 'md:max-w-xl';

  return createPortal(
    <div
      className={`fixed inset-0 z-[80] flex ${
        sheetOnMobile ? 'items-end md:items-center' : 'items-center'
      } justify-center md:p-6`}
      style={{ backgroundColor: 'var(--overlay-scrim)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
    >
      <div
        className={`w-full bg-[#FFFFFF] dark:bg-[#013237] text-[#013237] dark:text-[#EAF9E7] border border-[#C0E6BA]/70 dark:border-[#4CA771]/55 ${sizeClass} ${
          sheetOnMobile ? 'rounded-t-3xl md:rounded-2xl max-h-[88dvh] md:max-h-[90dvh]' : 'rounded-2xl max-h-[88dvh]'
        } flex flex-col overflow-hidden nb-sheet-in`}
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        {sheetOnMobile && (
          <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
            <div className="w-10 h-1 rounded-full bg-[#4CA771]/40" />
          </div>
        )}
        {(title || headerActions) && (
          <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b shrink-0">
            <h2 className="font-display font-semibold text-base truncate">{title}</h2>
            <div className="flex items-center gap-1 shrink-0">
              {headerActions}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
        <div className={`overflow-y-auto overscroll-contain flex-1 px-5 py-4 ${footer ? '' : 'pb-safe'}`}>
          {children}
        </div>
        {footer && (
          <div className="px-5 py-3.5 border-t shrink-0 bg-inherit pb-safe">{footer}</div>
        )}
      </div>
    </div>,
    document.body
  );
}
