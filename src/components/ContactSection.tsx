import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, Phone, Send } from 'lucide-react';
import { BRANCHES, BRAND, HOURS } from '../data.js';
import type { BranchInfo } from '../types/restaurant';
import { ArabianDivider } from './ArabianDivider';
import { Heading } from './Heading';

interface ContactSectionProps {
  branches?: BranchInfo[];
  selectedBranchId: string;
  onSelectBranch: (branchId: string) => void;
}

interface SubmittedInquiry {
  name: string;
  phone: string;
  message: string;
  branchName: string;
}

export function ContactSection({
  branches,
  selectedBranchId,
  onSelectBranch,
}: ContactSectionProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<SubmittedInquiry | null>(null);

  const branchList = branches && branches.length > 0 ? branches : BRANCHES;
  const activeBranch =
    branchList.find((branch) => branch.id === selectedBranchId) || branchList[0];

  const defaultWhatsAppText = encodeURIComponent(
    `Hello ${BRAND.name} (${activeBranch.name} branch), I would like to inquire about dining or placing an order.`
  );
  const whatsappUrl = `https://wa.me/91${activeBranch.phone}?text=${defaultWhatsAppText}`;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const digits = phone.replace(/\D/g, '');
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (trimmedMessage.length < 4) {
      setError('Please enter a brief message.');
      return;
    }

    setError('');
    setSubmitted({
      name: trimmedName,
      phone: phone.trim(),
      message: trimmedMessage,
      branchName: activeBranch.name,
    });
    setName('');
    setPhone('');
    setMessage('');
  };

  return (
    <section
      id="contact"
      className="relative py-20 sm:py-28 bg-[#12110f] arabian-lattice-bg border-t border-[#d4a24c]/15"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <ArabianDivider className="mb-10" />

        <div className="max-w-2xl mx-auto text-center">
          <Heading
            as="h2"
            className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-[#f5f0e8]"
          >
            Contact Frenza Mandi
          </Heading>
          <p className="mt-4 text-sm sm:text-base text-[#a89f91]">
            Reach our Madurai kitchens by phone, WhatsApp, or send us a message below.
          </p>
        </div>

        <div className="mt-12 sm:mt-14 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl bg-[#151412] border border-[#d4a24c]/20 p-6 sm:p-8">
            <div>
              <Heading
                as="h3"
                center={false}
                className="font-serif text-2xl font-semibold text-[#f5f0e8]"
              >
                Reach Us Directly
              </Heading>
              <p className="mt-2 text-sm text-[#a89f91]">
                Select a branch to call or message on WhatsApp directly.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#1c1a17] border border-[#d4a24c]/15">
                {BRANCHES.map((branch) => {
                  const isSelected = branch.id === activeBranch.id;
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => onSelectBranch(branch.id)}
                      className={`min-h-[40px] px-3 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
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

              <div className="mt-5 space-y-2 text-sm text-[#f5f0e8]/90">
                <p className="leading-relaxed">
                  {activeBranch.address} ({activeBranch.landmark})
                </p>
                <p className="text-xs text-[#a89f91]">
                  {activeBranch.hours || HOURS.fallbackNote}
                </p>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <a
                href={`tel:+91${activeBranch.phone}`}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors duration-200 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
              >
                <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  Call {activeBranch.name} ({activeBranch.phone})
                </span>
              </a>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#f5f0e8] bg-[#1c1a17] hover:bg-[#26231e] border border-[#d4a24c]/35 hover:border-[#d4a24c] rounded-lg transition-colors duration-200 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
              >
                <MessageCircle
                  className="h-4 w-4 text-[#d4a24c] shrink-0"
                  aria-hidden="true"
                />
                <span>WhatsApp {activeBranch.name}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl bg-[#151412] border border-[#d4a24c]/20 p-6 sm:p-8 flex flex-col justify-between">
            {submitted ? (
              <div className="flex flex-col items-start justify-center h-full py-4 space-y-4">
                <CheckCircle2
                  className="h-8 w-8 text-[#d4a24c]"
                  aria-hidden="true"
                />
                <Heading
                  as="h3"
                  center={false}
                  className="font-serif text-2xl font-semibold text-[#f5f0e8]"
                >
                  Message Prepared
                </Heading>
                <p className="text-sm text-[#a89f91] leading-relaxed">
                  Thank you, <span className="text-[#f5f0e8] font-medium">{submitted.name}</span>. Your message for the{' '}
                  <span className="text-[#d4a24c]">{submitted.branchName}</span> branch has been recorded. For the fastest reply, send it directly on WhatsApp or call us.
                </p>

                <div className="w-full rounded-lg bg-[#0d0d0d] border border-[#d4a24c]/15 p-4 text-xs text-[#a89f91] space-y-1">
                  <p>
                    Phone: <span className="text-[#f5f0e8] tabular-nums">{submitted.phone}</span>
                  </p>
                  <p>
                    Message: <span className="text-[#f5f0e8]">{submitted.message}</span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={`https://wa.me/91${activeBranch.phone}?text=${encodeURIComponent(
                      `Hello ${BRAND.name} (${submitted.branchName}),\nName: ${submitted.name}\nPhone: ${submitted.phone}\nMessage: ${submitted.message}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Send via WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmitted(null)}
                    className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-[#f5f0e8] bg-[#1c1a17] hover:bg-[#26231e] border border-[#d4a24c]/25 rounded-lg transition-colors cursor-pointer"
                  >
                    Send another message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <Heading
                  as="h3"
                  center={false}
                  className="font-serif text-2xl font-semibold text-[#f5f0e8]"
                >
                  Send a Message
                </Heading>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-[#a89f91] mb-1.5"
                    >
                      Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Your full name"
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#f5f0e8] placeholder:text-[#a89f91]/60 bg-[#0d0d0d] border border-[#d4a24c]/20 focus:border-[#d4a24c] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#d4a24c]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-medium text-[#a89f91] mb-1.5"
                    >
                      Phone
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#f5f0e8] placeholder:text-[#a89f91]/60 bg-[#0d0d0d] border border-[#d4a24c]/20 focus:border-[#d4a24c] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#d4a24c] tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#a89f91] mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Table inquiry, group platter request, or feedback..."
                    className="w-full px-3.5 py-2.5 text-sm text-[#f5f0e8] placeholder:text-[#a89f91]/60 bg-[#0d0d0d] border border-[#d4a24c]/20 focus:border-[#d4a24c] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#d4a24c] resize-y"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#e06c5c]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Send Message</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
