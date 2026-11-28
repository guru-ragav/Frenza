import { ASSETS } from '../assets.js';
import { STORY } from '../data.js';
import { ArabianDivider } from './ArabianDivider';
import { DishImage } from './DishImage';
import { Heading } from './Heading';

export function StorySection() {
  return (
    <section
      id="story"
      className="relative py-20 sm:py-28 bg-[#0d0d0d] border-t border-[#d4a24c]/15"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <ArabianDivider className="mb-10" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 relative rounded-xl overflow-hidden bg-[#151412] border border-[#d4a24c]/15 min-h-[280px]">
            <DishImage
              src={ASSETS.dishes['al-faham-mandi'].src}
              alt={ASSETS.dishes['al-faham-mandi'].alt}
              title={STORY.heading}
              className="h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0d0d0d]/60 via-transparent to-transparent"
              aria-hidden="true"
            />
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <Heading
              as="h2"
              center={false}
              className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-[#f5f0e8]"
            >
              {STORY.heading}
            </Heading>

            <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#d4a24c]">
              {STORY.lead}
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {STORY.cards.map((card) => (
                <article
                  key={card.id}
                  className="rounded-xl bg-[#151412] border border-[#d4a24c]/15 p-5 sm:p-6"
                >
                  <Heading
                    as="h3"
                    center={false}
                    className="font-serif text-xl font-semibold text-[#f5f0e8]"
                  >
                    {card.title}
                  </Heading>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#a89f91]">
                    {card.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
