import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { LEGAL_DOCS } from '../data.js';
import { Heading } from './Heading';

export type LegalDocType = 'privacy' | 'terms' | null;

interface LegalModalProps {
  docType: LegalDocType;
  onClose: () => void;
}

export function LegalModal({ docType, onClose }: LegalModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!docType) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [docType, onClose]);

  if (!docType) return null;

  const doc = LEGAL_DOCS[docType];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-xl bg-[#151412] border border-[#d4a24c]/25 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#d4a24c]/15">
          <div>
            <div id="legal-modal-title">
              <Heading
                as="h2"
                center={false}
                className="font-serif text-xl sm:text-2xl font-semibold text-[#f5f0e8]"
              >
                {doc.title}
              </Heading>
            </div>
            <p className="mt-1 text-xs text-[#d4a24c]">{doc.updatedNote}</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={`Close ${doc.title} dialog`}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#a89f91] hover:text-[#f5f0e8] hover:bg-[#1c1a17] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-sm leading-relaxed text-[#f5f0e8]/90">
          {doc.sections.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-[#d4a24c]/15 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
