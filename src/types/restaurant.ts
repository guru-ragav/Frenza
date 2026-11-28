export type BranchId = 'kk-nagar' | 'sambakulam';

export type MenuCategory =
  | 'Mandi Platters'
  | 'Al Faham Grills'
  | 'Mutton'
  | 'Sides'
  | 'Drinks';

export interface BranchPriceMap {
  'kk-nagar': number;
  sambakulam: number;
}

export interface BranchSoldOutMap {
  'kk-nagar': boolean;
  sambakulam: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  pricesByBranch: BranchPriceMap;
  soldOut: boolean;
  soldOutByBranch: BranchSoldOutMap;
  description: string;
  portionNote: string;
  category: MenuCategory;
  spiceLevel: number;
  imageKey: string;
  image: {
    src: string;
    alt: string;
  };
  sortOrder: number;
}

export interface OfferEntry {
  id: string;
  title: string;
  badge: string;
  description: string;
  price: string;
  dates: string;
  featured: boolean;
  active: boolean;
  sortOrder: number;
}

export interface BranchInfo {
  id: BranchId;
  name: string;
  address: string;
  landmark: string;
  phone: string;
  phoneFormatted: string;
  mapQuery: string;
  hours: string;
}

export type OrderStatus =
  | 'received'
  | 'preparing'
  | 'out for delivery'
  | 'delivered';

export type OrderType = 'Delivery' | 'Pickup' | 'Dine-in';

export interface OrderLineItem {
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  note: string;
}

export interface FirestoreOrder {
  id: string;
  branchId: BranchId;
  branchName: string;
  orderType: OrderType;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  orderNotes: string;
  items: OrderLineItem[];
  subtotal: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AdminStaffMember {
  uid: string;
  email: string;
  role: 'staff' | 'owner';
}
