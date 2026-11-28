import { useEffect, useRef } from 'react';
import { Phone, X } from 'lucide-react';
import { BRANCHES } from '../data.js';
import { Heading } from './Heading';

interface CallSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CallSheet({ isOpen, onClose }: CallSheetProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Call a Frenza Mandi branch"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md rounded-xl bg-[#151412] border border-[#d4a24c]/25 p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#d4a24c]/15">
          <Heading
            as="h2"
            center={false}
            className="font-serif text-xl font-semibold text-[#f5f0e8]"
          >
            Call a Branch
          </Heading>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close call sheet"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#a89f91] hover:text-[#f5f0e8] hover:bg-[#1c1a17] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {BRANCHES.map((branch) => (
            <a
              key={branch.id}
              href={`tel:+91${branch.phone}`}
              onClick={onClose}
              className="flex items-center justify-between gap-4 rounded-lg bg-[#1c1a17] hover:bg-[#26231e] border border-[#d4a24c]/20 p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
            >
              <div className="min-w-0">
                <Heading
                  as="h3"
                  center={false}
                  className="font-serif text-base font-semibold text-[#f5f0e8]"
                >
                  {branch.name}
                </Heading>
                <p className="text-xs text-[#a89f91] truncate mt-0.5">
                  {branch.address}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#d4a24c] tabular-nums shrink-0">
                <Phone className="h-4 w-4" aria-hidden="true" />
                {branch.phone}
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
