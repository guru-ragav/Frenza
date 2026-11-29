import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
  Users,
} from 'lucide-react';
import { BRANCHES, BRAND, reservationPolicy } from '../data.js';
import { ArabianDivider } from './ArabianDivider';
import { Heading } from './Heading';

interface ReservationSectionProps {
  selectedBranchId: string;
  onSelectBranch: (branchId: string) => void;
}

interface ReservationErrors {
  branch?: string;
  date?: string;
  time?: string;
  partySize?: string;
  name?: string;
  phone?: string;
}

interface ConfirmedReservation {
  branchName: string;
  branchPhone: string;
  date: string;
  time: string;
  partySize: number;
  name: string;
  phone: string;
  messageText: string;
  whatsappUrl: string;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

const primaryPolicyLine = reservationPolicy[0] || '';
const firstPolicySentence = primaryPolicyLine.includes('.')
  ? `${primaryPolicyLine.split('.')[0].trim()}.`
  : primaryPolicyLine;
const graceWindowMatch = primaryPolicyLine.match(
  /within\s+(.+?)\s+of\s+your\s+booked\s+time/i
);
const graceWindowPhrase = graceWindowMatch
  ? graceWindowMatch[1].trim()
  : 'the booked window';

export function ReservationSection({
  selectedBranchId,
  onSelectBranch,
}: ReservationSectionProps) {
  const today = getTodayIsoDate();
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('19:30');
  const [partySize, setPartySize] = useState('4');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<ReservationErrors>({});
  const [confirmed, setConfirmed] = useState<ConfirmedReservation | null>(null);

  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [policyError, setPolicyError] = useState('');

  const waLinkRef = useRef<HTMLAnchorElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const reserveButtonRef = useRef<HTMLButtonElement | null>(null);

  const activeBranch =
    BRANCHES.find((branch) => branch.id === selectedBranchId) || BRANCHES[0];

  const formatMessage = (params: {
    branchName: string;
    dateVal: string;
    timeVal: string;
    guests: number;
    guestName: string;
    guestPhone: string;
  }) => {
    return [
      `*${BRAND.name} — Table Reservation*`,
      `Branch: ${params.branchName}`,
      `Date: ${params.dateVal}`,
      `Time: ${params.timeVal}`,
      `Party Size: ${params.guests} ${params.guests === 1 ? 'guest' : 'guests'}`,
      `Name: ${params.guestName}`,
      `Phone: ${params.guestPhone}`,
      `Policy accepted: arrive within ${graceWindowPhrase} of booked time.`,
    ].join('\n');
  };

  const parsedPartySize = Math.max(0, Number.parseInt(partySize, 10) || 0);
  const previewWhatsappUrl = `https://wa.me/91${activeBranch.phone}?text=${encodeURIComponent(
    formatMessage({
      branchName: activeBranch.name,
      dateVal: date,
      timeVal: time,
      guests: parsedPartySize,
      guestName: name.trim(),
      guestPhone: phone.trim(),
    })
  )}`;

  const closePolicyModalAndReturnFocus = () => {
    setIsPolicyModalOpen(false);
    setPolicyAccepted(false);
    setPolicyError('');
    requestAnimationFrame(() => {
      reserveButtonRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!isPolicyModalOpen) return;

    const frame = requestAnimationFrame(() => {
      dialogRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePolicyModalAndReturnFocus();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), a[href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (active === first || active === dialogRef.current) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPolicyModalOpen]);

  const validate = (): ReservationErrors => {
    const nextErrors: ReservationErrors = {};
    if (!activeBranch) {
      nextErrors.branch = 'Please choose a branch.';
    }
    if (!date) {
      nextErrors.date = 'Please select a reservation date.';
    }
    if (!time) {
      nextErrors.time = 'Please select a reservation time.';
    }
    const guests = Number.parseInt(partySize, 10);
    if (!Number.isFinite(guests) || guests < 1 || guests > 40) {
      nextErrors.partySize = 'Enter a party size between 1 and 40 guests.';
    }
    if (name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }
    const normalizedPhone = normalizeIndianPhone(phone);
    if (!/^\d{10}$/.test(normalizedPhone)) {
      nextErrors.phone = 'Please enter a valid 10-digit mobile number.';
    }
    return nextErrors;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setPolicyAccepted(false);
    setPolicyError('');
    setIsPolicyModalOpen(true);
  };

  const handleConfirmReservation = () => {
    if (!policyAccepted) {
      setPolicyError('Please accept the policy to continue.');
      return;
    }

    const guests = Number.parseInt(partySize, 10);
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    const messageText = formatMessage({
      branchName: activeBranch.name,
      dateVal: date,
      timeVal: time,
      guests,
      guestName: trimmedName,
      guestPhone: trimmedPhone,
    });

    const whatsappUrl = `https://wa.me/91${activeBranch.phone}?text=${encodeURIComponent(
      messageText
    )}`;

    if (waLinkRef.current) {
      waLinkRef.current.href = whatsappUrl;
      waLinkRef.current.click();
    }

    setConfirmed({
      branchName: activeBranch.name,
      branchPhone: activeBranch.phone,
      date,
      time,
      partySize: guests,
      name: trimmedName,
      phone: trimmedPhone,
      messageText,
      whatsappUrl,
    });

    setIsPolicyModalOpen(false);
    setPolicyAccepted(false);
    setPolicyError('');
    setDate(getTodayIsoDate());
    setTime('19:30');
    setPartySize('4');
    setName('');
    setPhone('');
    setErrors({});
  };

  return (
    <section
      id="reserve"
      className="relative py-20 sm:py-28 bg-[#0d0d0d] border-t border-[#d4a24c]/15"
    >
      <a
        ref={waLinkRef}
        href={previewWhatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      >
        WhatsApp Table Reservation
      </a>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <ArabianDivider className="mb-10" />

        <div className="max-w-2xl mx-auto text-center">
          <Heading
            as="h2"
            className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-[#f5f0e8]"
          >
            Table Reservation
          </Heading>
          <p className="mt-4 text-sm sm:text-base text-[#a89f91]">
            Book your table at KK Nagar or Sambakulam and send your request directly via WhatsApp.
          </p>
        </div>

        <div className="mt-12 rounded-xl bg-[#151412]/95 border border-[#d4a24c]/20 p-6 sm:p-8 lg:p-10">
          {confirmed ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="h-7 w-7 text-[#d4a24c] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <Heading
                    as="h3"
                    center={false}
                    className="font-serif text-2xl font-semibold text-[#f5f0e8]"
                  >
                    Reservation Request Sent
                  </Heading>
                  <p className="mt-1.5 text-sm text-[#f5f0e8] font-medium">
                    Reservation request sent. {firstPolicySentence}
                  </p>
                  <p className="mt-1 text-xs sm:text-sm text-[#a89f91]">
                    Your table request for{' '}
                    <span className="text-[#f5f0e8] font-medium">
                      {confirmed.branchName}
                    </span>{' '}
                    is formatted below. Tap to open WhatsApp if it did not launch automatically.
                  </p>
                </div>
              </div>

              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-[#f5f0e8]/90 bg-[#0d0d0d] border border-[#d4a24c]/15 rounded-lg p-4 leading-relaxed">
                {confirmed.messageText}
              </pre>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={confirmed.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Open WhatsApp ({confirmed.branchPhone})</span>
                </a>
                <button
                  type="button"
                  onClick={() => setConfirmed(null)}
                  className="min-h-[46px] px-6 py-2.5 text-sm font-medium text-[#f5f0e8] bg-[#1c1a17] hover:bg-[#26231e] border border-[#d4a24c]/25 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
                >
                  Book another table
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <div>
                <Heading
                  as="h3"
                  center={false}
                  className="font-serif text-xl sm:text-2xl font-semibold text-[#f5f0e8]"
                >
                  Reservation Details
                </Heading>
                <p className="mt-1 text-xs sm:text-sm text-[#a89f91]">
                  Select your preferred Madurai branch and dining time.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#a89f91] mb-2">
                  Branch
                </label>
                <div
                  role="radiogroup"
                  aria-label="Reservation branch"
                  className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#1c1a17] border border-[#d4a24c]/15"
                >
                  {BRANCHES.map((branch) => {
                    const isSelected = branch.id === activeBranch.id;
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => onSelectBranch(branch.id)}
                        className={`min-h-[42px] px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] ${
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="reserve-date"
                    className="flex items-center gap-1.5 text-xs font-medium text-[#a89f91] mb-1.5"
                  >
                    <Calendar
                      className="h-3.5 w-3.5 text-[#d4a24c]"
                      aria-hidden="true"
                    />
                    <span>Date</span>
                  </label>
                  <input
                    id="reserve-date"
                    type="date"
                    min={today}
                    required
                    value={date}
                    onChange={(event) => {
                      setDate(event.target.value);
                      if (errors.date) {
                        setErrors((prev) => ({ ...prev, date: undefined }));
                      }
                    }}
                    className={`w-full min-h-[44px] px-3.5 py-2 text-sm text-[#f5f0e8] bg-[#0d0d0d] border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#d4a24c] tabular-nums [color-scheme:dark] ${
                      errors.date
                        ? 'border-[#e06c5c]'
                        : 'border-[#d4a24c]/20 focus:border-[#d4a24c]'
                    }`}
                  />
                  {errors.date && (
                    <p role="alert" className="mt-1 text-xs text-[#e06c5c]">
                      {errors.date}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reserve-time"
                    className="flex items-center gap-1.5 text-xs font-medium text-[#a89f91] mb-1.5"
                  >
                    <Clock
                      className="h-3.5 w-3.5 text-[#d4a24c]"
                      aria-hidden="true"
                    />
                    <span>Time</span>
                  </label>
                  <input
                    id="reserve-time"
                    type="time"
                    required
                    value={time}
                    onChange={(event) => {
                      setTime(event.target.value);
                      if (errors.time) {
                        setErrors((prev) => ({ ...prev, time: undefined }));
                      }
                    }}
                    className={`w-full min-h-[44px] px-3.5 py-2 text-sm text-[#f5f0e8] bg-[#0d0d0d] border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#d4a24c] tabular-nums [color-scheme:dark] ${
                      errors.time
                        ? 'border-[#e06c5c]'
                        : 'border-[#d4a24c]/20 focus:border-[#d4a24c]'
                    }`}
                  />
                  {errors.time && (
                    <p role="alert" className="mt-1 text-xs text-[#e06c5c]">
                      {errors.time}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reserve-party"
                    className="flex items-center gap-1.5 text-xs font-medium text-[#a89f91] mb-1.5"
                  >
                    <Users
                      className="h-3.5 w-3.5 text-[#d4a24c]"
                      aria-hidden="true"
                    />
                    <span>Party size</span>
                  </label>
                  <input
                    id="reserve-party"
                    type="number"
                    min={1}
                    max={40}
                    required
                    value={partySize}
                    onChange={(event) => {
                      setPartySize(event.target.value);
                      if (errors.partySize) {
                        setErrors((prev) => ({
                          ...prev,
                          partySize: undefined,
                        }));
                      }
                    }}
                    className={`w-full min-h-[44px] px-3.5 py-2 text-sm text-[#f5f0e8] bg-[#0d0d0d] border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#d4a24c] tabular-nums ${
                      errors.partySize
                        ? 'border-[#e06c5c]'
                        : 'border-[#d4a24c]/20 focus:border-[#d4a24c]'
                    }`}
                  />
                  {errors.partySize && (
                    <p role="alert" className="mt-1 text-xs text-[#e06c5c]">
                      {errors.partySize}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reserve-name"
                    className="block text-xs font-medium text-[#a89f91] mb-1.5"
                  >
                    Name
                  </label>
                  <input
                    id="reserve-name"
                    type="text"
                    required
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      if (errors.name) {
                        setErrors((prev) => ({ ...prev, name: undefined }));
                      }
                    }}
                    placeholder="Your full name"
                    className={`w-full min-h-[44px] px-3.5 py-2 text-sm text-[#f5f0e8] placeholder:text-[#a89f91]/60 bg-[#0d0d0d] border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#d4a24c] ${
                      errors.name
                        ? 'border-[#e06c5c]'
                        : 'border-[#d4a24c]/20 focus:border-[#d4a24c]'
                    }`}
                  />
                  {errors.name && (
                    <p role="alert" className="mt-1 text-xs text-[#e06c5c]">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reserve-phone"
                    className="block text-xs font-medium text-[#a89f91] mb-1.5"
                  >
                    Phone
                  </label>
                  <input
                    id="reserve-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      if (errors.phone) {
                        setErrors((prev) => ({ ...prev, phone: undefined }));
                      }
                    }}
                    placeholder="10-digit mobile number"
                    className={`w-full min-h-[44px] px-3.5 py-2 text-sm text-[#f5f0e8] placeholder:text-[#a89f91]/60 bg-[#0d0d0d] border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#d4a24c] tabular-nums ${
                      errors.phone
                        ? 'border-[#e06c5c]'
                        : 'border-[#d4a24c]/20 focus:border-[#d4a24c]'
                    }`}
                  />
                  {errors.phone && (
                    <p role="alert" className="mt-1 text-xs text-[#e06c5c]">
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-xs text-[#a89f91]">
                  Sends directly to {activeBranch.name} ({activeBranch.phone}) via WhatsApp after policy confirmation.
                </p>
                <button
                  ref={reserveButtonRef}
                  type="submit"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors duration-200 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Reserve a table</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {isPolicyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0d0d]/95 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closePolicyModalAndReturnFocus();
            }
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reservation-policy-title"
            tabIndex={-1}
            className="w-full max-w-xl my-auto rounded-xl bg-[#151412] border border-[#d4a24c]/35 p-5 sm:p-8 shadow-2xl space-y-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
          >
            <div id="reservation-policy-title">
              <Heading
                as="h2"
                center={false}
                className="font-serif text-2xl sm:text-3xl font-semibold text-[#f5f0e8]"
              >
                Before you reserve
              </Heading>
            </div>

            <div className="rounded-lg bg-[#0d0d0d] border border-[#d4a24c]/20 p-4 space-y-2 text-xs sm:text-sm">
              <p className="text-xs font-medium text-[#d4a24c]">
                Booking Summary
              </p>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                <div className="flex justify-between sm:block gap-2">
                  <dt className="text-[#a89f91] text-xs">Branch</dt>
                  <dd className="text-[#f5f0e8] font-medium">
                    {activeBranch.name}
                  </dd>
                </div>
                <div className="flex justify-between sm:block gap-2">
                  <dt className="text-[#a89f91] text-xs">Name</dt>
                  <dd className="text-[#f5f0e8] font-medium">{name.trim()}</dd>
                </div>
                <div className="flex justify-between sm:block gap-2">
                  <dt className="text-[#a89f91] text-xs">Date</dt>
                  <dd className="text-[#f5f0e8] tabular-nums">{date}</dd>
                </div>
                <div className="flex justify-between sm:block gap-2">
                  <dt className="text-[#a89f91] text-xs">Time</dt>
                  <dd className="text-[#f5f0e8] tabular-nums">{time}</dd>
                </div>
                <div className="flex justify-between sm:block gap-2">
                  <dt className="text-[#a89f91] text-xs">Party Size</dt>
                  <dd className="text-[#f5f0e8] tabular-nums">
                    {parsedPartySize} {parsedPartySize === 1 ? 'guest' : 'guests'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-3">
              <Heading
                as="h3"
                center={false}
                className="font-serif text-lg sm:text-xl font-semibold text-[#f5f0e8]"
              >
                Reservation Policy
              </Heading>
              <ol className="list-decimal pl-5 space-y-3 text-sm leading-relaxed text-[#f5f0e8]/90">
                {reservationPolicy.map((rule, index) => (
                  <li key={index}>{rule}</li>
                ))}
              </ol>
            </div>

            <div className="space-y-2">
              <label className="flex items-start gap-3 rounded-lg bg-[#0d0d0d] border border-[#d4a24c]/25 p-3.5 cursor-pointer select-none focus-within:ring-2 focus-within:ring-[#d4a24c]">
                <input
                  type="checkbox"
                  checked={policyAccepted}
                  onChange={(event) => {
                    setPolicyAccepted(event.target.checked);
                    if (event.target.checked && policyError) {
                      setPolicyError('');
                    }
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#d4a24c] rounded cursor-pointer focus:outline-none"
                />
                <span className="text-sm text-[#f5f0e8]">
                  I have read and agree to the reservation policy
                </span>
              </label>

              {policyError && (
                <p role="alert" className="text-xs font-medium text-[#e06c5c]">
                  {policyError}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={closePolicyModalAndReturnFocus}
                className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 text-sm font-medium text-[#f5f0e8] bg-[#1c1a17] hover:bg-[#26231e] border border-[#d4a24c]/30 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
              >
                Back to edit
              </button>
              <button
                type="button"
                disabled={!policyAccepted}
                aria-disabled={!policyAccepted}
                onClick={handleConfirmReservation}
                className="w-full sm:flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] disabled:opacity-45 disabled:hover:bg-[#d4a24c] disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Confirm reservation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
