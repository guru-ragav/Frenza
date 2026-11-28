import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { BRANCHES, BRAND } from '../data.js';
import {
  createFirestoreOrder,
  getItemPriceForBranch,
  isItemSoldOutForBranch,
} from '../services/firestoreService';
import type { BranchId, MenuItem, OrderType } from '../types/restaurant';
import type { CartEntry } from '../utils/cartStorage';
import { DishImage } from './DishImage';
import { Heading } from './Heading';

interface OrderDrawerProps {
  isOpen: boolean;
  menuItems: MenuItem[];
  selectedBranchId: string;
  cartItems: Record<string, CartEntry>;
  onClose: () => void;
  onSelectBranch: (branchId: string) => void;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
  onRemoveItem: (itemId: string) => void;
  onUpdateNote: (itemId: string, note: string) => void;
  onClearOrder: () => void;
}

type DrawerView = 'cart' | 'checkout' | 'confirmed';

interface FieldErrors {
  name?: string;
  phone?: string;
  address?: string;
  cart?: string;
}

interface ConfirmedOrder {
  orderId?: string;
  savingToCloud: boolean;
  cloudError?: string;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  deliveryAddress?: string;
  orderNotes?: string;
  branchName: string;
  branchPhone: string;
  subtotal: number;
  summaryText: string;
  whatsappUrl: string;
}

const ORDER_TYPES: OrderType[] = ['Delivery', 'Pickup', 'Dine-in'];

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

export function OrderDrawer({
  isOpen,
  menuItems,
  selectedBranchId,
  cartItems,
  onClose,
  onSelectBranch,
  onIncrement,
  onDecrement,
  onRemoveItem,
  onUpdateNote,
  onClearOrder,
}: OrderDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<DrawerView>('cart');
  const [orderType, setOrderType] = useState<OrderType>('Delivery');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(
    null
  );

  const waLinkRef = useRef<HTMLAnchorElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      const frame = requestAnimationFrame(() => {
        setIsVisible(true);
        closeButtonRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
    setIsVisible(false);
    const timer = setTimeout(() => {
      setShouldRender(false);
      setView('cart');
      setErrors({});
      setConfirmedOrder(null);
    }, 220);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  const activeBranch =
    BRANCHES.find((branch) => branch.id === selectedBranchId) || BRANCHES[0];

  const selectedItems = menuItems.filter(
    (item) => (cartItems[item.id]?.quantity || 0) > 0
  );

  const soldOutItemsInCart = selectedItems.filter((item) =>
    isItemSoldOutForBranch(item, activeBranch.id)
  );

  const availableSelectedItems = selectedItems.filter(
    (item) => !isItemSoldOutForBranch(item, activeBranch.id)
  );

  const subtotal = availableSelectedItems.reduce(
    (sum, item) =>
      sum +
      getItemPriceForBranch(item, activeBranch.id) *
        (cartItems[item.id]?.quantity || 0),
    0
  );

  const formatWhatsAppMessage = (params: {
    branchName: string;
    type: OrderType;
    name: string;
    phone: string;
    address: string;
    notes: string;
  }) => {
    const itemLines = availableSelectedItems.map((item) => {
      const entry = cartItems[item.id];
      const unitPrice = getItemPriceForBranch(item, activeBranch.id);
      const line = `• ${item.name} × ${entry.quantity} — ${BRAND.currency}${
        unitPrice * entry.quantity
      }`;
      return entry.note.trim() ? `${line}\n  Note: ${entry.note.trim()}` : line;
    });

    const lines = [
      `*${BRAND.name} — New Order*`,
      `Branch: ${params.branchName}`,
      `Order Type: ${params.type}`,
      '',
      '*Items:*',
      ...itemLines,
      '',
      `*Total: ${BRAND.currency}${subtotal}*`,
      '',
      '*Customer Details:*',
      `Name: ${params.name}`,
      `Phone: ${params.phone}`,
    ];

    if (params.type === 'Delivery' && params.address) {
      lines.push(`Address: ${params.address}`);
    }
    if (params.notes) {
      lines.push(`Notes: ${params.notes}`);
    }

    return lines.join('\n');
  };

  const previewSummary = formatWhatsAppMessage({
    branchName: activeBranch.name,
    type: orderType,
    name: customerName.trim(),
    phone: customerPhone.trim(),
    address: deliveryAddress.trim(),
    notes: orderNotes.trim(),
  });

  const previewWhatsappUrl = `https://wa.me/91${activeBranch.phone}?text=${encodeURIComponent(
    previewSummary
  )}`;

  const handleCopySummary = async (customText: string) => {
    try {
      await navigator.clipboard.writeText(customText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const validateCheckout = (): FieldErrors => {
    const nextErrors: FieldErrors = {};

    if (availableSelectedItems.length === 0) {
      nextErrors.cart =
        'Please add at least one available item before placing an order.';
    }
    if (soldOutItemsInCart.length > 0) {
      nextErrors.cart = `Remove sold-out items (${soldOutItemsInCart
        .map((i) => i.name)
        .join(', ')}) before placing your order.`;
    }
    if (customerName.trim().length < 2) {
      nextErrors.name = 'Please enter your name (at least 2 characters).';
    }
    const normalizedPhone = normalizeIndianPhone(customerPhone);
    if (!/^\d{10}$/.test(normalizedPhone)) {
      nextErrors.phone = 'Please enter a valid 10-digit mobile number.';
    }
    if (orderType === 'Delivery' && deliveryAddress.trim().length < 10) {
      nextErrors.address =
        'Please enter your full delivery address (at least 10 characters).';
    }

    return nextErrors;
  };

  const handlePlaceOrder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateCheckout();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const trimmedName = customerName.trim();
    const trimmedPhone = normalizeIndianPhone(customerPhone);
    const trimmedAddress = deliveryAddress.trim();
    const trimmedNotes = orderNotes.trim();

    const summaryText = formatWhatsAppMessage({
      branchName: activeBranch.name,
      type: orderType,
      name: trimmedName,
      phone: trimmedPhone,
      address: trimmedAddress,
      notes: trimmedNotes,
    });

    const whatsappUrl = `https://wa.me/91${activeBranch.phone}?text=${encodeURIComponent(
      summaryText
    )}`;

    const orderItemsPayload = availableSelectedItems.map((item) => {
      const entry = cartItems[item.id];
      const unitPrice = getItemPriceForBranch(item, activeBranch.id);
      return {
        itemId: item.id,
        name: item.name,
        quantity: entry.quantity,
        unitPrice,
        lineTotal: unitPrice * entry.quantity,
        note: entry.note.trim(),
      };
    });

    setErrors({});
    setConfirmedOrder({
      savingToCloud: true,
      customerName: trimmedName,
      customerPhone: trimmedPhone,
      orderType,
      deliveryAddress: orderType === 'Delivery' ? trimmedAddress : undefined,
      orderNotes: trimmedNotes || undefined,
      branchName: activeBranch.name,
      branchPhone: activeBranch.phone,
      subtotal,
      summaryText,
      whatsappUrl,
    });
    setView('confirmed');

    // Trigger native anchor click synchronously inside user submit gesture
    waLinkRef.current?.click();

    void createFirestoreOrder({
      branchId: activeBranch.id as BranchId,
      branchName: activeBranch.name,
      orderType,
      customerName: trimmedName,
      customerPhone: trimmedPhone,
      deliveryAddress: trimmedAddress,
      orderNotes: trimmedNotes,
      items: orderItemsPayload,
      subtotal,
    })
      .then((orderId) => {
        setConfirmedOrder((prev) =>
          prev
            ? {
                ...prev,
                orderId,
                savingToCloud: false,
              }
            : prev
        );
      })
      .catch(() => {
        setConfirmedOrder((prev) =>
          prev
            ? {
                ...prev,
                savingToCloud: false,
                cloudError:
                  'Could not sync order online, please send via WhatsApp below.',
              }
            : prev
        );
      });
  };

  const drawerHeadingTitle =
    view === 'cart'
      ? 'Your Cart'
      : view === 'checkout'
      ? 'Checkout'
      : 'Order Prepared';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Frenza Mandi Cart and Checkout"
    >
      <div
        className={`fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity duration-200 motion-reduce:transition-none ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Hidden anchor used to open WhatsApp cleanly without window.open */}
      <a
        ref={waLinkRef}
        href={previewWhatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      >
        WhatsApp Order
      </a>

      <div
        className={`relative z-10 flex h-full w-full max-w-md flex-col bg-[#12110f] border-l border-[#d4a24c]/20 shadow-2xl transform transition-transform duration-200 ease-out motion-reduce:transition-none ${
          isVisible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#d4a24c]/15 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {view === 'checkout' && (
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setView('cart');
                }}
                aria-label="Back to cart"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#a89f91] hover:text-[#f5f0e8] hover:bg-[#1c1a17] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <Heading
              as="h2"
              center={false}
              className="font-serif text-xl sm:text-2xl font-semibold text-[#f5f0e8]"
            >
              {drawerHeadingTitle}
            </Heading>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close cart drawer"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#a89f91] hover:text-[#f5f0e8] hover:bg-[#1c1a17] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {view !== 'confirmed' && (
            <div>
              <p className="text-xs font-medium text-[#a89f91] mb-2">
                Selected branch
              </p>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#1c1a17] border border-[#d4a24c]/15">
                {BRANCHES.map((branch) => {
                  const isSelected = branch.id === activeBranch.id;
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => onSelectBranch(branch.id)}
                      className={`min-h-[40px] px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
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
              <p className="mt-2 text-xs text-[#a89f91] leading-relaxed">
                {activeBranch.address} ({activeBranch.landmark})
              </p>
            </div>
          )}

          {view !== 'confirmed' && soldOutItemsInCart.length > 0 && (
            <div
              role="alert"
              className="rounded-xl bg-[#2a1716] border border-[#8f2524]/60 p-3.5 flex items-start gap-2.5 text-xs text-[#f5f0e8]"
            >
              <AlertTriangle
                className="h-4 w-4 text-[#e06c5c] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Unavailable at {activeBranch.name}:{' '}
                <strong>
                  {soldOutItemsInCart.map((i) => i.name).join(', ')}
                </strong>
                . Remove sold-out dishes or switch branch to continue.
              </span>
            </div>
          )}

          {view === 'cart' && (
            <>
              {selectedItems.length === 0 ? (
                <div className="rounded-xl bg-[#151412] border border-[#d4a24c]/15 p-6 text-center">
                  <ShoppingBag
                    className="h-8 w-8 text-[#d4a24c]/60 mx-auto"
                    aria-hidden="true"
                  />
                  <Heading
                    as="h3"
                    className="mt-3 font-serif text-lg font-semibold text-[#f5f0e8]"
                  >
                    Your cart is empty
                  </Heading>
                  <p className="mt-1.5 text-sm text-[#a89f91]">
                    Add platters from the menu to prepare your order.
                  </p>
                  <a
                    href="#menu"
                    onClick={onClose}
                    className="mt-4 inline-flex items-center justify-center min-h-[40px] px-5 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors"
                  >
                    Browse menu
                  </a>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs font-medium text-[#a89f91]">
                      Selected items ({selectedItems.length})
                    </p>
                    <button
                      type="button"
                      onClick={onClearOrder}
                      className="text-xs text-[#a89f91] hover:text-[#d4a24c] underline underline-offset-4 cursor-pointer"
                    >
                      Clear cart
                    </button>
                  </div>

                  <div className="space-y-4">
                    {selectedItems.map((item) => {
                      const entry = cartItems[item.id];
                      const unitPrice = getItemPriceForBranch(
                        item,
                        activeBranch.id
                      );
                      const isSoldOut = isItemSoldOutForBranch(
                        item,
                        activeBranch.id
                      );
                      const lineTotal = unitPrice * entry.quantity;

                      return (
                        <div
                          key={item.id}
                          className={`rounded-xl bg-[#151412] border p-4 space-y-3 ${
                            isSoldOut
                              ? 'border-[#8f2524]/60 opacity-80'
                              : 'border-[#d4a24c]/15'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="h-16 w-20 rounded-lg overflow-hidden bg-[#1c1a17] shrink-0">
                              <DishImage
                                src={item.image.src}
                                alt={item.image.alt}
                                title={item.name}
                                width={80}
                                height={64}
                                className="h-full w-full object-cover"
                              />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <Heading
                                    as="h3"
                                    center={false}
                                    className="font-serif text-base font-semibold text-[#f5f0e8]"
                                  >
                                    {item.name}
                                  </Heading>
                                  {isSoldOut && (
                                    <span className="inline-block mt-1 px-2 py-0.5 text-[11px] font-semibold rounded bg-[#8f2524] text-[#f5f0e8]">
                                      Sold out at {activeBranch.name}
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(item.id)}
                                  aria-label={`Remove ${item.name} from cart`}
                                  className="min-h-[32px] min-w-[32px] -mt-1 -mr-1 inline-flex items-center justify-center text-[#a89f91] hover:text-[#c94132] transition-colors cursor-pointer rounded-md"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>

                              <div className="mt-2 flex items-center justify-between gap-2">
                                <span className="tabular-nums text-xs text-[#a89f91]">
                                  {BRAND.currency}
                                  {unitPrice} each
                                </span>

                                <div className="flex items-center gap-2">
                                  <div className="flex items-center rounded-lg bg-[#1c1a17] border border-[#d4a24c]/25 p-0.5">
                                    <button
                                      type="button"
                                      onClick={() => onDecrement(item.id)}
                                      aria-label={`Decrease quantity of ${item.name}`}
                                      className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md text-[#f5f0e8] hover:text-[#d4a24c] cursor-pointer"
                                    >
                                      <Minus
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                    <span className="w-7 text-center tabular-nums text-sm font-semibold text-[#f5f0e8]">
                                      {entry.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onIncrement(item.id)}
                                      disabled={isSoldOut}
                                      aria-label={`Increase quantity of ${item.name}`}
                                      className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md text-[#f5f0e8] hover:text-[#d4a24c] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                                    >
                                      <Plus
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </div>

                                  <span className="tabular-nums text-sm font-semibold text-[#d4a24c] min-w-[54px] text-right">
                                    {BRAND.currency}
                                    {lineTotal}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor={`note-${item.id}`}
                              className="sr-only"
                            >
                              Cooking or spice note for {item.name}
                            </label>
                            <input
                              id={`note-${item.id}`}
                              type="text"
                              value={entry.note}
                              onChange={(event) =>
                                onUpdateNote(item.id, event.target.value)
                              }
                              maxLength={160}
                              placeholder="Add cooking or spice note (optional)"
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs text-[#f5f0e8] placeholder:text-[#a89f91]/65 bg-[#0d0d0d] border border-[#d4a24c]/15 focus:border-[#d4a24c] rounded-lg focus:outline-none transition-colors"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {view === 'checkout' && (
            <form
              id="checkout-form"
              onSubmit={handlePlaceOrder}
              noValidate
              className="space-y-4"
            >
              <div>
                <p className="text-xs font-medium text-[#a89f91] mb-2">
                  Order type
                </p>
                <div
                  role="radiogroup"
                  aria-label="Order type"
                  className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#1c1a17] border border-[#d4a24c]/15"
                >
                  {ORDER_TYPES.map((type) => {
                    const isSelected = orderType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => {
                          setOrderType(type);
                          if (type !== 'Delivery' && errors.address) {
                            setErrors((prev) => ({
                              ...prev,
                              address: undefined,
                            }));
                          }
                        }}
                        className={`min-h-[38px] px-2.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#d4a24c] text-[#0d0d0d] font-semibold'
                            : 'text-[#a89f91] hover:text-[#f5f0e8]'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-medium text-[#a89f91] mb-1.5"
                >
                  Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(event) => {
                    setCustomerName(event.target.value);
                    if (errors.name) {
                      setErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name ? 'checkout-name-error' : undefined
                  }
                  placeholder="Enter your full name"
                  className={`w-full min-h-[42px] px-3.5 py-2 text-sm text-[#f5f0e8] placeholder:text-[#a89f91]/60 bg-[#0d0d0d] border rounded-lg focus:outline-none ${
                    errors.name
                      ? 'border-[#e06c5c] focus:border-[#e06c5c]'
                      : 'border-[#d4a24c]/20 focus:border-[#d4a24c]'
                  }`}
                />
                {errors.name && (
                  <p
                    id="checkout-name-error"
                    role="alert"
                    className="mt-1.5 text-xs text-[#e06c5c]"
                  >
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-medium text-[#a89f91] mb-1.5"
                >
                  Phone
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(event) => {
                    setCustomerPhone(event.target.value);
                    if (errors.phone) {
                      setErrors((prev) => ({ ...prev, phone: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={
                    errors.phone ? 'checkout-phone-error' : undefined
                  }
                  placeholder="10-digit mobile number"
                  className={`w-full min-h-[42px] px-3.5 py-2 text-sm text-[#f5f0e8] placeholder:text-[#a89f91]/60 bg-[#0d0d0d] border rounded-lg focus:outline-none tabular-nums ${
                    errors.phone
                      ? 'border-[#e06c5c] focus:border-[#e06c5c]'
                      : 'border-[#d4a24c]/20 focus:border-[#d4a24c]'
                  }`}
                />
                {errors.phone && (
                  <p
                    id="checkout-phone-error"
                    role="alert"
                    className="mt-1.5 text-xs text-[#e06c5c]"
                  >
                    {errors.phone}
                  </p>
                )}
              </div>

              {orderType === 'Delivery' && (
                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-medium text-[#a89f91] mb-1.5"
                  >
                    Delivery address
                  </label>
                  <textarea
                    id="checkout-address"
                    required
                    rows={3}
                    value={deliveryAddress}
                    onChange={(event) => {
                      setDeliveryAddress(event.target.value);
                      if (errors.address) {
                        setErrors((prev) => ({ ...prev, address: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(errors.address)}
                    aria-describedby={
                      errors.address ? 'checkout-address-error' : undefined
                    }
                    placeholder="House / flat no., street, landmark, Madurai"
                    className={`w-full px-3.5 py-2 text-sm text-[#f5f0e8] placeholder:text-[#a89f91]/60 bg-[#0d0d0d] border rounded-lg focus:outline-none resize-y ${
                      errors.address
                        ? 'border-[#e06c5c] focus:border-[#e06c5c]'
                        : 'border-[#d4a24c]/20 focus:border-[#d4a24c]'
                    }`}
                  />
                  {errors.address && (
                    <p
                      id="checkout-address-error"
                      role="alert"
                      className="mt-1.5 text-xs text-[#e06c5c]"
                    >
                      {errors.address}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="checkout-notes"
                  className="block text-xs font-medium text-[#a89f91] mb-1.5"
                >
                  Order notes (optional)
                </label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  maxLength={250}
                  value={orderNotes}
                  onChange={(event) => setOrderNotes(event.target.value)}
                  placeholder={
                    orderType === 'Dine-in'
                      ? 'Number of guests or arrival time...'
                      : orderType === 'Pickup'
                      ? 'Preferred pickup time...'
                      : 'Landmark or delivery instructions...'
                  }
                  className="w-full px-3.5 py-2 text-sm text-[#f5f0e8] placeholder:text-[#a89f91]/60 bg-[#0d0d0d] border border-[#d4a24c]/20 focus:border-[#d4a24c] rounded-lg focus:outline-none resize-y"
                />
              </div>

              <div className="rounded-xl bg-[#151412] border border-[#d4a24c]/15 p-4 space-y-2.5">
                <Heading
                  as="h3"
                  center={false}
                  className="font-serif text-base font-semibold text-[#f5f0e8]"
                >
                  Order Breakdown
                </Heading>
                <ul className="space-y-1.5 text-xs text-[#a89f91]">
                  {availableSelectedItems.map((item) => {
                    const entry = cartItems[item.id];
                    const unitPrice = getItemPriceForBranch(
                      item,
                      activeBranch.id
                    );
                    return (
                      <li key={item.id} className="flex justify-between gap-2">
                        <span>
                          {item.name} × {entry.quantity}
                          {entry.note.trim() ? ` (${entry.note.trim()})` : ''}
                        </span>
                        <span className="tabular-nums text-[#f5f0e8]">
                          {BRAND.currency}
                          {unitPrice * entry.quantity}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {errors.cart && (
                <p role="alert" className="text-xs font-medium text-[#e06c5c]">
                  {errors.cart}
                </p>
              )}
            </form>
          )}

          {view === 'confirmed' && confirmedOrder && (
            <div className="rounded-xl bg-[#151412] border border-[#d4a24c]/25 p-5 space-y-4">
              <CheckCircle2
                className="h-8 w-8 text-[#d4a24c]"
                aria-hidden="true"
              />
              <Heading
                as="h3"
                center={false}
                className="font-serif text-xl font-semibold text-[#f5f0e8]"
              >
                Order Recorded for {confirmedOrder.branchName}
              </Heading>
              <p className="text-sm text-[#a89f91] leading-relaxed">
                Your {confirmedOrder.orderType.toLowerCase()} order for{' '}
                <span className="text-[#f5f0e8] font-medium">
                  {confirmedOrder.customerName}
                </span>{' '}
                is ready. If WhatsApp did not open automatically, tap below to send it directly.
              </p>

              {confirmedOrder.orderId && (
                <p className="text-xs text-[#d4a24c] tabular-nums font-medium">
                  Order Reference: {confirmedOrder.orderId} (Status: received)
                </p>
              )}
              {confirmedOrder.savingToCloud && (
                <p className="text-xs text-[#a89f91]">
                  Saving order to kitchen queue...
                </p>
              )}
              {confirmedOrder.cloudError && (
                <p className="text-xs text-[#e06c5c]">
                  {confirmedOrder.cloudError}
                </p>
              )}

              <pre className="whitespace-pre-wrap font-sans text-xs text-[#f5f0e8]/90 bg-[#0d0d0d] border border-[#d4a24c]/15 rounded-lg p-3.5 leading-relaxed">
                {confirmedOrder.summaryText}
              </pre>

              <div className="space-y-2.5 pt-1">
                <a
                  href={confirmedOrder.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Open WhatsApp ({confirmedOrder.branchPhone})</span>
                </a>

                <a
                  href={`tel:+91${confirmedOrder.branchPhone}`}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#f5f0e8] bg-[#1c1a17] hover:bg-[#26231e] border border-[#d4a24c]/30 rounded-lg transition-colors"
                >
                  <Phone className="h-4 w-4 text-[#d4a24c]" aria-hidden="true" />
                  <span className="tabular-nums">
                    Call {confirmedOrder.branchName} ({confirmedOrder.branchPhone})
                  </span>
                </a>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopySummary(confirmedOrder.summaryText)}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#a89f91] hover:text-[#f5f0e8] bg-[#1c1a17] border border-[#d4a24c]/15 rounded-lg cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-[#d4a24c]"
                          aria-hidden="true"
                        />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy text</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setView('checkout')}
                    className="min-h-[40px] inline-flex items-center justify-center px-3 py-2 text-xs font-medium text-[#a89f91] hover:text-[#f5f0e8] bg-[#1c1a17] border border-[#d4a24c]/15 rounded-lg cursor-pointer"
                  >
                    Edit details
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {view !== 'confirmed' && (
          <div className="border-t border-[#d4a24c]/20 bg-[#151412] px-5 py-4 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[#a89f91]">Total</span>
              <span className="tabular-nums text-xl font-semibold text-[#d4a24c]">
                {BRAND.currency}
                {subtotal}
              </span>
            </div>

            {view === 'cart' ? (
              <div className="flex flex-col gap-2.5">
                {availableSelectedItems.length > 0 && (
                  <button
                    type="button"
                    disabled={soldOutItemsInCart.length > 0}
                    onClick={() => setView('checkout')}
                    className="w-full min-h-[46px] inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
                  >
                    Proceed to Checkout ({activeBranch.name})
                  </button>
                )}

                <a
                  href={`tel:+91${activeBranch.phone}`}
                  className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c] ${
                    availableSelectedItems.length > 0
                      ? 'text-[#f5f0e8] bg-[#1c1a17] hover:bg-[#26231e] border border-[#d4a24c]/25'
                      : 'text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868]'
                  }`}
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span className="tabular-nums">
                    Call {activeBranch.name} ({activeBranch.phone})
                  </span>
                </a>
              </div>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5f0e8]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Place order</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
