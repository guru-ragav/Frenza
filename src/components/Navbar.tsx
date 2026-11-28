import { ShoppingBag } from 'lucide-react';
import { BRAND, NAVIGATION } from '../data.js';

interface NavbarProps {
  totalItems: number;
  onOpenOrder: () => void;
}

export function Navbar({ totalItems, onOpenOrder }: NavbarProps) {
  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-[#0d0d0d]/85 backdrop-blur-md border-b border-[#d4a24c]/15">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#f5f0e8] hover:text-[#d4a24c] transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] rounded-sm"
        >
          {BRAND.name}
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#a89f91]"
        >
          {NAVIGATION.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="py-1 border-b border-transparent hover:border-[#d4a24c] hover:text-[#f5f0e8] transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] rounded-sm"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenOrder}
            aria-label={`Open cart (${totalItems} ${totalItems === 1 ? 'item' : 'items'})`}
            className="min-h-[40px] inline-flex items-center gap-2.5 px-3.5 py-1.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0d0d]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Cart</span>
            <span
              className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-md bg-[#0d0d0d] text-[#d4a24c] text-xs font-bold tabular-nums"
              aria-live="polite"
            >
              {totalItems}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
