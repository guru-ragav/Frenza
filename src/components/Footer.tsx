import { BRANCHES, BRAND, SITEMAP_LINKS } from '../data.js';
import { Heading } from './Heading';
import type { LegalDocType } from './LegalModal';

interface FooterProps {
  onOpenLegal: (docType: Exclude<LegalDocType, null>) => void;
  onNavigateAdmin: () => void;
}

export function Footer({ onOpenLegal, onNavigateAdmin }: FooterProps) {
  return (
    <footer
      id="footer"
      className="bg-[#0a0a0a] border-t border-[#d4a24c]/20 pt-14 pb-24 md:pb-14"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-[#d4a24c]/15">
          <div className="min-w-0">
            <Heading
              as="h4"
              center={false}
              className="font-serif text-2xl font-semibold text-[#f5f0e8]"
            >
              {BRAND.name}
            </Heading>
            <p className="mt-2 text-sm text-[#d4a24c]">{BRAND.tagline}</p>
            <p className="mt-1 text-xs text-[#a89f91]">{BRAND.city}</p>
          </div>

          <nav aria-label="Sitemap" className="min-w-0">
            <Heading
              as="h5"
              center={false}
              className="font-serif text-base font-semibold text-[#f5f0e8]"
            >
              Sitemap
            </Heading>
            <ul className="mt-3 space-y-2 text-sm text-[#a89f91]">
              {SITEMAP_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="inline-block py-0.5 hover:text-[#d4a24c] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] rounded-sm"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0">
            <Heading
              as="h5"
              center={false}
              className="font-serif text-base font-semibold text-[#f5f0e8]"
            >
              Direct Contact
            </Heading>
            <ul className="mt-3 space-y-2.5 text-sm text-[#a89f91]">
              {BRANCHES.map((branch) => (
                <li
                  key={branch.id}
                  className="flex items-center justify-between gap-4"
                >
                  <span>{branch.name}</span>
                  <a
                    href={`tel:+91${branch.phone}`}
                    className="tabular-nums font-medium text-[#f5f0e8] hover:text-[#d4a24c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] rounded-sm"
                  >
                    {branch.phone}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0">
            <Heading
              as="h5"
              center={false}
              className="font-serif text-base font-semibold text-[#f5f0e8]"
            >
              Legal &amp; Compliance
            </Heading>
            <ul className="mt-3 space-y-2 text-sm text-[#a89f91]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="py-0.5 hover:text-[#d4a24c] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] rounded-sm"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="py-0.5 hover:text-[#d4a24c] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] rounded-sm"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <a
                  href="/sitemap.xml"
                  className="inline-block py-0.5 hover:text-[#d4a24c] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] rounded-sm"
                >
                  XML Sitemap
                </a>
              </li>
              <li>
                <a
                  href="/admin"
                  onClick={(event) => {
                    event.preventDefault();
                    onNavigateAdmin();
                  }}
                  className="inline-block py-0.5 text-[#d4a24c]/90 hover:text-[#d4a24c] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] rounded-sm"
                >
                  Staff Admin
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#a89f91]">
          <p className="tabular-nums text-[#f5f0e8]/90">
            FSSAI License No. {BRAND.fssai}
          </p>
          <p>{BRAND.name} · Madurai</p>
        </div>
      </div>
    </footer>
  );
}
