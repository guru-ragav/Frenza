import { Phone, ShoppingBag } from 'lucide-react';

interface MobileStickyBarProps {
  totalItems: number;
  onOpenOrder: () => void;
  onOpenCall: () => void;
}

export function MobileStickyBar({
  totalItems,
  onOpenOrder,
  onOpenCall,
}: MobileStickyBarProps) {
  return (
    <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#0d0d0d]/95 backdrop-blur-md border-t border-[#d4a24c]/25 px-3 py-1.5">
      <div className="mx-auto max-w-md grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onOpenOrder}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] active:bg-[#e4b868] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
        >
          <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">
            {totalItems > 0 ? `Order (${totalItems})` : 'Order'}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenCall}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[#f5f0e8] bg-[#1c1a17] active:bg-[#26231e] border border-[#d4a24c]/35 rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
        >
          <Phone className="h-4 w-4 text-[#d4a24c] shrink-0" aria-hidden="true" />
          <span>Call</span>
        </button>
      </div>
    </div>
  );
}
