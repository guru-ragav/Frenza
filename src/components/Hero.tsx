import { useState } from 'react';
import { ASSETS } from '../assets.js';
import { BRAND } from '../data.js';
import { Heading } from './Heading';

interface HeroProps {
  onOrderClick: () => void;
}

export function Hero({ onOrderClick }: HeroProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="top"
      className="relative min-h-[100svh] flex items-center justify-center overflow-hidden bg-[#0d0d0d] pt-16"
    >
      {!imgError ? (
        <img
          src={ASSETS.hero.src}
          alt={ASSETS.hero.alt}
          width={1920}
          height={1080}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-60"
        />
      ) : (
        <div
          className="absolute inset-0 arabian-lattice-bg bg-gradient-to-b from-[#1a1510] via-[#0d0d0d] to-[#0d0d0d]"
          aria-hidden="true"
        />
      )}

      <div
        className="absolute inset-0 bg-gradient-to-b from-[#0d0d0d]/75 via-[#0d0d0d]/50 to-[#0d0d0d]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-radial from-transparent via-[#0d0d0d]/25 to-[#0d0d0d]/85"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-4xl px-5 sm:px-8 py-20 text-center flex flex-col items-center">
        <p className="text-sm sm:text-base font-medium tracking-wide text-[#d4a24c] mb-4">
          {BRAND.tagline}
        </p>

        <Heading
          as="h1"
          className="font-serif text-[2.6rem] sm:text-6xl md:text-7xl lg:text-[5.25rem] font-semibold tracking-tight leading-[1.08] text-[#f5f0e8]"
        >
          {BRAND.name}
        </Heading>

        <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#f5f0e8]/85">
          {BRAND.heroSubtext}
        </p>

        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
          <button
            type="button"
            onClick={onOrderClick}
            className="w-full sm:w-auto min-h-[48px] px-8 py-3 text-base font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0d0d]"
          >
            Order now
          </button>
          <a
            href="#menu"
            className="w-full sm:w-auto min-h-[48px] px-8 py-3 inline-flex items-center justify-center text-base font-medium text-[#f5f0e8] bg-[#151412]/80 hover:bg-[#1c1a17] border border-[#d4a24c]/40 hover:border-[#d4a24c] rounded-lg transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
          >
            View menu
          </a>
        </div>
      </div>
    </section>
  );
}
