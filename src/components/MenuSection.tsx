import { useMemo, useState } from 'react';
import { Minus, Plus, Search, X } from 'lucide-react';
import {
  BRANCHES,
  BRAND,
  MENU_CATEGORIES,
  MENU_META,
} from '../data.js';
import {
  getItemPriceForBranch,
  isItemSoldOutForBranch,
} from '../services/firestoreService';
import type { MenuItem } from '../types/restaurant';
import type { CartEntry } from '../utils/cartStorage';
import { ArabianDivider } from './ArabianDivider';
import { DishImage } from './DishImage';
import { Heading } from './Heading';
import { SpiceIndicator } from './SpiceIndicator';

interface MenuSectionProps {
  menuItems: MenuItem[];
  selectedBranchId: string;
  onSelectBranch: (branchId: string) => void;
  cartItems: Record<string, CartEntry>;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
}

export function MenuSection({
  menuItems,
  selectedBranchId,
  onSelectBranch,
  cartItems,
  onIncrement,
  onDecrement,
}: MenuSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Only show categories from MENU_CATEGORIES that have at least one dish
  const availableCategories = useMemo(() => {
    const populated = MENU_CATEGORIES.filter((category) =>
      menuItems.some((item) => item.category === category)
    );
    return populated.length > 1 ? ['All', ...populated] : populated;
  }, [menuItems]);

  const activeCategoryValid = availableCategories.includes(selectedCategory)
    ? selectedCategory
    : availableCategories[0] || 'All';

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchesCategory =
        activeCategoryValid === 'All' || item.category === activeCategoryValid;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.portionNote.toLowerCase().includes(query)
      );
    });
  }, [menuItems, activeCategoryValid, searchQuery]);

  const getGridContainerClass = (count: number) => {
    if (count === 1) return 'grid grid-cols-1 max-w-lg mx-auto gap-6';
    if (count === 2 || count === 4) {
      return 'grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8';
    }
    if (count === 3) {
      return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8';
    }
    return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 lg:gap-8';
  };

  return (
    <section id="menu" className="relative py-20 sm:py-28 bg-[#0d0d0d]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <ArabianDivider className="mb-10" />

        <div className="max-w-2xl mx-auto text-center">
          <Heading
            as="h2"
            className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-[#f5f0e8]"
          >
            {MENU_META.heading}
          </Heading>
          <p className="mt-4 text-sm sm:text-base text-[#a89f91]">
            {MENU_META.note}
          </p>

          <div className="mt-6 inline-flex flex-col items-center gap-1.5">
            <span className="text-xs text-[#a89f91]">
              Menu prices &amp; availability for branch:
            </span>
            <div
              role="radiogroup"
              aria-label="Branch for menu prices and availability"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#151412] border border-[#d4a24c]/20"
            >
              {BRANCHES.map((branch) => {
                const isSelected = branch.id === selectedBranchId;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onSelectBranch(branch.id)}
                    className={`min-h-[36px] px-3.5 py-1 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] ${
                      isSelected
                        ? 'bg-[#d4a24c] text-[#0d0d0d] font-semibold'
                        : 'text-[#a89f91] hover:text-[#f5f0e8]'
                    }`}
                  >
                    {branch.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {availableCategories.length > 0 && (
            <div
              role="tablist"
              aria-label="Menu categories"
              className="flex flex-wrap items-center gap-1.5 p-1 bg-[#151412] border border-[#d4a24c]/15 rounded-lg w-full md:w-auto"
            >
              {availableCategories.map((category) => {
                const isActive = activeCategoryValid === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(category)}
                    className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] ${
                      isActive
                        ? 'bg-[#d4a24c] text-[#0d0d0d] font-semibold'
                        : 'text-[#a89f91] hover:text-[#f5f0e8]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          )}

          <div className="relative w-full md:w-72 shrink-0">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#a89f91]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search dishes..."
              aria-label="Search menu dishes"
              className="w-full min-h-[42px] pl-10 pr-9 py-2 text-sm text-[#f5f0e8] placeholder:text-[#a89f91]/70 bg-[#151412] border border-[#d4a24c]/20 focus:border-[#d4a24c] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#d4a24c] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] inline-flex items-center justify-center text-[#a89f91] hover:text-[#f5f0e8] cursor-pointer rounded-md"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="mt-12 rounded-xl bg-[#151412] border border-[#d4a24c]/15 px-6 py-12 text-center">
            <Heading
              as="h3"
              className="font-serif text-xl sm:text-2xl font-semibold text-[#f5f0e8]"
            >
              No matching dishes
            </Heading>
            <p className="mt-2 text-sm text-[#a89f91]">
              Try another search term or view all available platters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-5 min-h-[40px] px-5 py-2 text-sm font-medium text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className={`mt-10 ${getGridContainerClass(filteredItems.length)}`}>
            {filteredItems.map((item, index) => {
              const qty = cartItems[item.id]?.quantity || 0;
              const unitPrice = getItemPriceForBranch(item, selectedBranchId);
              const soldOut = isItemSoldOutForBranch(item, selectedBranchId);
              const colSpanClass =
                filteredItems.length === 5
                  ? index < 3
                    ? 'lg:col-span-2'
                    : index === 3
                    ? 'lg:col-span-3'
                    : 'md:col-span-2 lg:col-span-3'
                  : '';

              return (
                <article
                  key={item.id}
                  className={`group flex flex-col justify-between rounded-xl bg-[#151412] border transition-colors duration-200 overflow-hidden ${colSpanClass} ${
                    soldOut
                      ? 'border-[#8f2524]/45 opacity-90'
                      : 'border-[#d4a24c]/15 hover:border-[#d4a24c]/40'
                  }`}
                >
                  <div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1c1a17]">
                      <DishImage
                        src={item.image.src}
                        alt={item.image.alt}
                        title={item.name}
                        className={`h-full w-full object-cover transition-transform duration-300 ease-out ${
                          soldOut ? 'grayscale-[45%] brightness-75' : 'group-hover:scale-[1.03]'
                        }`}
                      />
                      {soldOut && (
                        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-[#8f2524] text-[#f5f0e8] text-xs font-semibold tracking-wide shadow">
                          Sold Out
                        </div>
                      )}
                      <div
                        className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#151412] to-transparent"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="px-6 pt-3 pb-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2 text-xs text-[#a89f91]">
                          <span>{item.category}</span>
                          {item.portionNote && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#d4a24c]">
                                {item.portionNote}
                              </span>
                            </>
                          )}
                        </div>
                        <SpiceIndicator level={item.spiceLevel} />
                      </div>

                      <div className="flex items-baseline justify-between gap-4">
                        <Heading
                          as="h3"
                          center={false}
                          className="font-serif text-xl sm:text-2xl font-semibold text-[#f5f0e8]"
                        >
                          {item.name}
                        </Heading>
                        <span className="tabular-nums text-lg sm:text-xl font-semibold text-[#d4a24c] shrink-0">
                          {BRAND.currency}
                          {unitPrice}
                        </span>
                      </div>

                      {item.description && (
                        <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#a89f91]">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-2">
                    {soldOut ? (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="w-full min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-[#f5f0e8]/75 bg-[#2a1716] border border-[#8f2524]/45 rounded-lg cursor-not-allowed"
                      >
                        Sold out at this branch
                      </button>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onIncrement(item.id)}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between min-h-[44px] rounded-lg bg-[#1c1a17] border border-[#d4a24c]/50 px-2">
                        <button
                          type="button"
                          onClick={() => onDecrement(item.id)}
                          aria-label={`Remove one ${item.name}`}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[#f5f0e8] hover:text-[#d4a24c] transition-colors cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="tabular-nums text-sm font-semibold text-[#f5f0e8]">
                          {qty} in cart
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(item.id)}
                          aria-label={`Add one more ${item.name}`}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[#f5f0e8] hover:text-[#d4a24c] transition-colors cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
