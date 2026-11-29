// Single source of truth for Frenza Mandi content.
// Edit menu items, prices, branches, hours, or offers here without touching components.

import { ASSETS } from './assets.js';

export const BRAND = {
  name: 'Frenza Mandi',
  tagline: "Madurai's first authentic Arabian dine",
  heroSubtext:
    'Non-veg Arabian platters slow-cooked and charcoal-grilled over embers, served with fragrant mandi rice across Madurai.',
  city: 'Madurai, Tamil Nadu',
  currency: '₹',
  fssai: '12426012000027',
};

export const MENU_META = {
  heading: 'The Mandi Menu',
  note: 'Non-veg only · All platters are served with fragrant mandi rice',
};

export const MENU_CATEGORIES = [
  'Mandi Platters',
  'Al Faham Grills',
  'Mutton',
  'Sides',
  'Drinks',
];

export const MENU_ITEMS = [
  {
    id: 'al-faham-mandi',
    name: 'Al Faham Mandi',
    price: 270,
    description:
      'charcoal-grilled Arabian chicken marinated in Middle Eastern spices, yogurt and garlic',
    portionNote: '',
    category: 'Mandi Platters',
    spiceLevel: 2,
    image: ASSETS.dishes['al-faham-mandi'],
  },
  {
    id: 'peri-peri-al-faham-mandi',
    name: 'Peri Peri Al Faham Mandi',
    price: 285,
    description:
      'smoky peri peri marinade against fragrant mild mandi rice',
    portionNote: '',
    category: 'Mandi Platters',
    spiceLevel: 3,
    image: ASSETS.dishes['peri-peri-al-faham-mandi'],
  },
  {
    id: 'honey-al-faham-mandi',
    name: 'Honey Al Faham Mandi',
    price: 285,
    description:
      'mildly spiced charcoal-grilled chicken, a filling everyday platter',
    portionNote: '',
    category: 'Mandi Platters',
    spiceLevel: 1,
    image: ASSETS.dishes['honey-al-faham-mandi'],
  },
  {
    id: 'varaval-al-faham-mandi',
    name: 'Varaval Al Faham Mandi',
    price: 330,
    description: '',
    portionNote: '',
    category: 'Mandi Platters',
    spiceLevel: 3,
    image: ASSETS.dishes['varaval-al-faham-mandi'],
  },
  {
    id: 'mutton-mandi',
    name: 'Mutton Mandi',
    price: 900,
    description: '',
    portionNote: 'portion for 2',
    category: 'Mutton',
    spiceLevel: 2,
    image: ASSETS.dishes['mutton-mandi'],
  },
];

// Update branch hours here when ready (set schedule to e.g. '12:00 PM – 11:00 PM').
export const HOURS = {
  heading: 'Kitchen Hours',
  schedule: '',
  fallbackNote: 'Call your nearest branch for today’s dining & takeaway timings',
};

// Add seasonal specials or combo announcements here when active.
export const offers = [
  {
    id: 'unlimited-chicken-mandi',
    title: 'Unlimited Chicken Mandi',
    badge: 'Upcoming Offer',
    description:
      'Charcoal-grilled Arabian chicken served with fragrant mandi rice.',
    price: 'TODO: Owner to confirm price',
    dates: 'TODO: Owner to confirm dates',
    featured: true,
  },
];

export const STORY = {
  heading: 'Our Story',
  lead: 'Madurai’s first authentic Arabian dine, crafted around slow-steamed mandi rice and open-ember grilling.',
  cards: [
    {
      id: 'what-is-mandi',
      title: 'What Mandi Is',
      body: 'Originating in the Arabian Peninsula, mandi pairs fluffy long-grain basmati rice steeped in gentle whole spices with deeply marinated chicken or tender mutton, creating a fragrant platter meant to be shared.',
    },
    {
      id: 'why-charcoal',
      title: 'Cooked Over Charcoal',
      body: 'Grilling over glowing charcoal embers locks in natural juices while building a crisp, caramelized spice crust. As the meat rests over the rice, delicate wood-ember smoke seasons every grain.',
    },
  ],
};

export const BRANCHES = [
  {
    id: 'kk-nagar',
    name: 'KK Nagar',
    address: 'Door No. 30A, Kamalam Plaza, KK Nagar, Madurai',
    landmark: 'near IndusInd Bank',
    phone: '9994559475',
    phoneFormatted: '+91 99945 59475',
    mapQuery: 'Kamalam Plaza, KK Nagar, Madurai',
    hours: HOURS.schedule,
  },
  {
    id: 'sambakulam',
    name: 'Sambakulam',
    address: 'Surveyor Colony to Mattuthavani Road, Kodikulam',
    landmark: 'opposite the Honda showroom',
    phone: '9207559475',
    phoneFormatted: '+91 92075 59475',
    mapQuery: 'Surveyor Colony to Mattuthavani Road, Kodikulam, Madurai',
    hours: HOURS.schedule,
  },
];

export const NAVIGATION = [
  { label: 'Menu', href: '#menu' },
  { label: 'Offers', href: '#offers' },
  { label: 'Reserve', href: '#reserve' },
  { label: 'Branches', href: '#branches' },
  { label: 'Contact', href: '#contact' },
];

export const SITEMAP_LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'Mandi Menu', href: '#menu' },
  { label: 'Special Offers', href: '#offers' },
  { label: 'Our Story', href: '#story' },
  { label: 'Madurai Branches', href: '#branches' },
  { label: 'Table Reservation', href: '#reserve' },
  { label: 'Contact Us', href: '#contact' },
];

// Placeholder legal documents — owner should review and update before publishing.
export const LEGAL_DOCS = {
  privacy: {
    title: 'Privacy Policy',
    updatedNote: 'Placeholder — Owner to confirm final policy details',
    sections: [
      'This website stores your selected menu items, cooking notes, and preferred Madurai branch locally in your browser so your cart stays intact between visits.',
      'When you submit an order, table reservation, or contact message via WhatsApp or phone, your details (name, phone number, and optional delivery address) are shared directly with the selected Frenza Mandi branch.',
      'TODO: Owner to confirm contact email, data retention period, and any analytics disclosure.',
    ],
  },
  terms: {
    title: 'Terms of Service',
    updatedNote: 'Placeholder — Owner to confirm final terms',
    sections: [
      'Menu availability, preparation times, and delivery coverage across Madurai are confirmed directly by the KK Nagar or Sambakulam branch upon order placement.',
      'All prices are listed in Indian Rupees (₹). Promotional offers are subject to confirmation by the respective branch.',
      'TODO: Owner to confirm dine-in, takeaway, delivery radius, and cancellation terms.',
    ],
  },
};

export const reservationPolicy = [
  'Please arrive within 15 minutes of your booked time. If you do not arrive within 15 minutes, your table will be given to the next guest.',
  'Your table may take 5 to 10 minutes to become free if the previous guests are still finishing their meal. Thank you for your patience.',
];
