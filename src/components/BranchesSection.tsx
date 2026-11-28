import { Clock, MapPin, Navigation, Phone } from 'lucide-react';
import { HOURS } from '../data.js';
import type { BranchInfo } from '../types/restaurant';
import { ArabianDivider } from './ArabianDivider';
import { Heading } from './Heading';

interface BranchesSectionProps {
  branches: BranchInfo[];
  selectedBranchId: string;
  onSelectBranch: (branchId: string) => void;
  onSelectBranchToOrder: (branchId: string) => void;
}

export function BranchesSection({
  branches,
  selectedBranchId,
  onSelectBranch,
  onSelectBranchToOrder,
}: BranchesSectionProps) {
  return (
    <section
      id="branches"
      className="relative py-20 sm:py-28 bg-[#12110f] arabian-lattice-bg border-t border-[#d4a24c]/15"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <ArabianDivider className="mb-10" />

        <div className="max-w-2xl mx-auto text-center">
          <Heading
            as="h2"
            className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-[#f5f0e8]"
          >
            Our Madurai Branches
          </Heading>
          <p className="mt-4 text-sm sm:text-base text-[#a89f91]">
            Choose your preferred branch for cart and checkout, or visit either Madurai kitchen.
          </p>

          <div className="mt-7 inline-flex flex-col items-center gap-2">
            <span className="text-xs font-medium text-[#a89f91]">
              Active branch for cart &amp; checkout
            </span>
            <div
              role="radiogroup"
              aria-label="Select active Madurai branch"
              className="inline-flex items-center gap-1.5 p-1 rounded-lg bg-[#151412] border border-[#d4a24c]/20"
            >
              {branches.map((branch) => {
                const isSelected = branch.id === selectedBranchId;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onSelectBranch(branch.id)}
                    className={`min-h-[40px] px-4 py-1.5 text-sm font-medium rounded-md transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] ${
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

        <div className="mt-12 sm:mt-14 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {branches.map((branch) => {
            const displayHours = branch.hours || HOURS.fallbackNote;
            const isSelected = branch.id === selectedBranchId;
            const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
              branch.mapQuery
            )}`;

            return (
              <article
                key={branch.id}
                className={`flex flex-col justify-between rounded-xl bg-[#151412]/95 border p-6 sm:p-8 transition-colors duration-200 ${
                  isSelected
                    ? 'border-[#d4a24c]/55'
                    : 'border-[#d4a24c]/20 hover:border-[#d4a24c]/35'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <Heading
                      as="h3"
                      center={false}
                      className="font-serif text-2xl sm:text-3xl font-semibold text-[#f5f0e8]"
                    >
                      {branch.name}
                    </Heading>
                    {isSelected && (
                      <span className="text-xs font-medium text-[#d4a24c] whitespace-nowrap shrink-0">
                        Selected for order
                      </span>
                    )}
                  </div>

                  <div className="mt-5 space-y-3.5 text-sm sm:text-base text-[#f5f0e8]/90">
                    <div className="flex items-start gap-3">
                      <MapPin
                        className="h-5 w-5 text-[#d4a24c] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="leading-relaxed">{branch.address}</p>
                        {branch.landmark && (
                          <p className="text-sm text-[#a89f91] mt-0.5">
                            ({branch.landmark})
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Clock
                        className="h-5 w-5 text-[#d4a24c] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p className="text-sm sm:text-base text-[#a89f91]">
                        {displayHours}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6">
                    <div className="relative h-56 w-full rounded-lg overflow-hidden bg-[#1a1815] border border-[#d4a24c]/15">
                      <iframe
                        title={`Map of ${branch.name}`}
                        src={`https://maps.google.com/maps?q=${encodeURIComponent(branch.mapQuery)}&output=embed`}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        style={{ border: 0, width: '100%', height: '100%' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-[#d4a24c]/15 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <a
                      href={`tel:+91${branch.phone}`}
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
                    >
                      <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="tabular-nums">Call {branch.phone}</span>
                    </a>

                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#f5f0e8] bg-[#1c1a17] hover:bg-[#26231e] border border-[#d4a24c]/30 hover:border-[#d4a24c] rounded-lg transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
                    >
                      <Navigation
                        className="h-4 w-4 text-[#d4a24c] shrink-0"
                        aria-hidden="true"
                      />
                      <span>Directions</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectBranchToOrder(branch.id)}
                    className="w-full min-h-[42px] px-4 py-2 text-xs sm:text-sm font-medium text-[#d4a24c] hover:text-[#0d0d0d] bg-transparent hover:bg-[#d4a24c] border border-[#d4a24c]/25 hover:border-[#d4a24c] rounded-lg transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
                  >
                    Order from {branch.name}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
