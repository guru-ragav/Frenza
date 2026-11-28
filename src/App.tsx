import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AdminPage } from './components/AdminPage';
import { BranchesSection } from './components/BranchesSection';
import { CallSheet } from './components/CallSheet';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { type LegalDocType, LegalModal } from './components/LegalModal';
import { MenuSection } from './components/MenuSection';
import { MobileStickyBar } from './components/MobileStickyBar';
import { Navbar } from './components/Navbar';
import { OffersSection } from './components/OffersSection';
import { OrderDrawer } from './components/OrderDrawer';
import { ReservationSection } from './components/ReservationSection';
import { StorySection } from './components/StorySection';
import { auth } from './firebase';
import {
  type PublicCatalogState,
  getDefaultBranchHours,
  getDefaultMenuItems,
  getDefaultOffers,
  getMergedBranches,
  subscribePublicCatalog,
} from './services/firestoreService';
import {
  type CartState,
  loadCartFromStorage,
  saveCartToStorage,
} from './utils/cartStorage';

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/';
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [catalog, setCatalog] = useState<PublicCatalogState>(() => ({
    menuItems: getDefaultMenuItems(),
    offers: getDefaultOffers(),
    branchHoursById: getDefaultBranchHours(),
    menuSource: 'fallback',
    offersSource: 'fallback',
    branchesSource: 'fallback',
  }));

  const [cart, setCart] = useState<CartState>(() => loadCartFromStorage());
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  const [isCallOpen, setIsCallOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribePublicCatalog((partial) => {
      setCatalog((prev) => ({ ...prev, ...partial }));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    saveCartToStorage(cart);
  }, [cart]);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () =>
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  const navigateTo = (targetPath: string) => {
    const normalized = normalizePath(targetPath);
    if (normalized !== pathname) {
      window.history.pushState({}, '', normalized);
      setPathname(normalized);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const mergedBranches = useMemo(
    () => getMergedBranches(catalog.branchHoursById),
    [catalog.branchHoursById]
  );

  const totalItems = Object.values(cart.items).reduce(
    (sum, entry) => sum + entry.quantity,
    0
  );

  const handleIncrement = (itemId: string) => {
    setCart((prev) => {
      const existing = prev.items[itemId];
      return {
        ...prev,
        items: {
          ...prev.items,
          [itemId]: {
            quantity: (existing?.quantity || 0) + 1,
            note: existing?.note || '',
          },
        },
      };
    });
  };

  const handleDecrement = (itemId: string) => {
    setCart((prev) => {
      const existing = prev.items[itemId];
      if (!existing) return prev;
      const nextQty = existing.quantity - 1;
      if (nextQty <= 0) {
        const { [itemId]: _, ...rest } = prev.items;
        return { ...prev, items: rest };
      }
      return {
        ...prev,
        items: {
          ...prev.items,
          [itemId]: {
            ...existing,
            quantity: nextQty,
          },
        },
      };
    });
  };

  const handleRemoveItem = (itemId: string) => {
    setCart((prev) => {
      const { [itemId]: _, ...rest } = prev.items;
      return { ...prev, items: rest };
    });
  };

  const handleUpdateNote = (itemId: string, note: string) => {
    setCart((prev) => {
      const existing = prev.items[itemId];
      if (!existing) return prev;
      return {
        ...prev,
        items: {
          ...prev.items,
          [itemId]: {
            ...existing,
            note,
          },
        },
      };
    });
  };

  const handleSelectBranch = (branchId: string) => {
    setCart((prev) => ({
      ...prev,
      branchId,
    }));
  };

  const handleSelectBranchToOrder = (branchId: string) => {
    handleSelectBranch(branchId);
    setIsOrderOpen(true);
  };

  const handleClearOrder = () => {
    setCart((prev) => ({
      ...prev,
      items: {},
    }));
  };

  if (pathname === '/admin') {
    return (
      <AdminPage
        authReady={authReady}
        currentUser={currentUser}
        menuItems={catalog.menuItems}
        offers={catalog.offers}
        branchHoursById={catalog.branchHoursById}
        menuSource={catalog.menuSource}
        offersSource={catalog.offersSource}
        branchesSource={catalog.branchesSource}
        onNavigateHome={() => navigateTo('/')}
      />
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#0d0d0d] text-[#f5f0e8]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#d4a24c] focus:text-[#0d0d0d] focus:text-sm focus:font-semibold focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#f5f0e8]"
      >
        Skip to main content
      </a>

      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar
        totalItems={totalItems}
        onOpenOrder={() => setIsOrderOpen(true)}
      />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        <Hero onOrderClick={() => setIsOrderOpen(true)} />

        <MenuSection
          menuItems={catalog.menuItems}
          selectedBranchId={cart.branchId}
          onSelectBranch={handleSelectBranch}
          cartItems={cart.items}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
        />

        <OffersSection
          offers={catalog.offers}
          selectedBranchId={cart.branchId}
        />

        <StorySection />

        <BranchesSection
          branches={mergedBranches}
          selectedBranchId={cart.branchId}
          onSelectBranch={handleSelectBranch}
          onSelectBranchToOrder={handleSelectBranchToOrder}
        />

        <ReservationSection
          selectedBranchId={cart.branchId}
          onSelectBranch={handleSelectBranch}
        />

        <ContactSection
          branches={mergedBranches}
          selectedBranchId={cart.branchId}
          onSelectBranch={handleSelectBranch}
        />
      </main>

      <Footer
        onOpenLegal={setLegalDoc}
        onNavigateAdmin={() => navigateTo('/admin')}
      />

      <MobileStickyBar
        totalItems={totalItems}
        onOpenOrder={() => setIsOrderOpen(true)}
        onOpenCall={() => setIsCallOpen(true)}
      />

      <OrderDrawer
        isOpen={isOrderOpen}
        menuItems={catalog.menuItems}
        selectedBranchId={cart.branchId}
        cartItems={cart.items}
        onClose={() => setIsOrderOpen(false)}
        onSelectBranch={handleSelectBranch}
        onIncrement={handleIncrement}
        onDecrement={handleDecrement}
        onRemoveItem={handleRemoveItem}
        onUpdateNote={handleUpdateNote}
        onClearOrder={handleClearOrder}
      />

      <CallSheet
        isOpen={isCallOpen}
        onClose={() => setIsCallOpen(false)}
      />

      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}
