import { Calendar, MessageCircle, Tag } from 'lucide-react';
import { BRANCHES, BRAND } from '../data.js';
import type { OfferEntry } from '../types/restaurant';
import { ArabianDivider } from './ArabianDivider';
import { Heading } from './Heading';

interface OffersSectionProps {
  offers: OfferEntry[];
  selectedBranchId: string;
}

export function OffersSection({
  offers,
  selectedBranchId,
}: OffersSectionProps) {
  const activeOffers = offers.filter((offer) => offer.active !== false);
  if (activeOffers.length === 0) return null;

  const activeBranch =
    BRANCHES.find((branch) => branch.id === selectedBranchId) || BRANCHES[0];

  const bannerOffer =
    activeOffers.find((offer) => offer.featured) || activeOffers[0];

  const getWhatsAppOfferUrl = (offerTitle: string) => {
    const text = encodeURIComponent(
      `Hello ${BRAND.name} (${activeBranch.name}), I would like to ask about the "${offerTitle}" offer.`
    );
    return `https://wa.me/91${activeBranch.phone}?text=${text}`;
  };

  return (
    <section
      id="offers"
      className="relative py-20 sm:py-28 bg-[#12110f] arabian-lattice-bg border-t border-[#d4a24c]/15"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <ArabianDivider className="mb-10" />

        <div className="max-w-2xl mx-auto text-center">
          <Heading
            as="h2"
            className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-[#f5f0e8]"
          >
            Special Offers
          </Heading>
          <p className="mt-4 text-sm sm:text-base text-[#a89f91]">
            Seasonal feasts and dining specials managed directly from our kitchen updates.
          </p>
        </div>

        {/* Highlight Banner */}
        <div className="mt-12 rounded-xl bg-gradient-to-br from-[#1c1813] via-[#151412] to-[#12110f] border border-[#d4a24c]/35 p-6 sm:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl">
              {bannerOffer.badge && (
                <p className="text-xs font-medium tracking-wide text-[#d4a24c] mb-2">
                  {bannerOffer.badge}
                </p>
              )}
              <Heading
                as="h3"
                center={false}
                className="font-serif text-2xl sm:text-3xl md:text-4xl font-semibold text-[#f5f0e8]"
              >
                {bannerOffer.title}
              </Heading>
              {bannerOffer.description && (
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#a89f91]">
                  {bannerOffer.description}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#f5f0e8]/90">
                <span className="inline-flex items-center gap-2">
                  <Tag className="h-4 w-4 text-[#d4a24c]" aria-hidden="true" />
                  <span className="tabular-nums font-medium">
                    {bannerOffer.price}
                  </span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Calendar
                    className="h-4 w-4 text-[#d4a24c]"
                    aria-hidden="true"
                  />
                  <span>{bannerOffer.dates}</span>
                </span>
              </div>
            </div>

            <div className="shrink-0">
              <a
                href={getWhatsAppOfferUrl(bannerOffer.title)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors duration-200 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ask {activeBranch.name} on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* Offer Cards */}
        <div
          className={`mt-8 grid gap-6 ${
            activeOffers.length === 1
              ? 'grid-cols-1 max-w-xl mx-auto'
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {activeOffers.map((offer) => (
            <article
              key={offer.id}
              className="flex flex-col justify-between rounded-xl bg-[#151412] border border-[#d4a24c]/20 p-6 sm:p-7"
            >
              <div>
                {offer.badge && (
                  <p className="text-xs text-[#d4a24c] mb-2">{offer.badge}</p>
                )}
                <Heading
                  as="h4"
                  center={false}
                  className="font-serif text-xl sm:text-2xl font-semibold text-[#f5f0e8]"
                >
                  {offer.title}
                </Heading>
                {offer.description && (
                  <p className="mt-3 text-sm leading-relaxed text-[#a89f91]">
                    {offer.description}
                  </p>
                )}
              </div>

              <div className="mt-6 pt-5 border-t border-[#d4a24c]/15 space-y-2 text-sm">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-xs text-[#a89f91]">Offer Price</span>
                  <span className="tabular-nums font-semibold text-[#d4a24c] text-right">
                    {offer.price}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-xs text-[#a89f91]">Valid Dates</span>
                  <span className="text-xs sm:text-sm text-[#f5f0e8]/90 text-right">
                    {offer.dates}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
