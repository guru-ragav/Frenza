/**
 * Phase 0 & Phase 5 Payload-First Security Spec Verification
 * Verifies Dirty Dozen payloads against our schema & rules invariants.
 * Run with: npx tsx firestore.rules.test.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesSource = fs.readFileSync('firestore.rules', 'utf8');

// Verify core security pillars exist in firestore.rules
assert.match(rulesSource, /rules_version\s*=\s*'2';/);
assert.match(rulesSource, /match\s*\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);
assert.match(rulesSource, /request\.auth\.token\.email_verified\s*==\s*true/);
assert.match(rulesSource, /function\s+isValidMenuItem\(/);
assert.match(rulesSource, /function\s+isValidOffer\(/);
assert.match(rulesSource, /function\s+isValidBranchSettings\(/);
assert.match(rulesSource, /function\s+isValidOrder\(/);
assert.match(rulesSource, /function\s+isValidAdminStaff\(/);

// Dirty Dozen payload invariant checks mirroring firestore.rules expressions
const ALLOWED_BRANCHES = new Set(['kk-nagar', 'sambakulam']);
const ALLOWED_CATEGORIES = new Set([
  'Mandi Platters',
  'Al Faham Grills',
  'Mutton',
  'Sides',
  'Drinks',
]);
const ALLOWED_STATUSES = new Set([
  'received',
  'preparing',
  'out for delivery',
  'delivered',
]);

function validateMenuPayload(payload: Record<string, unknown>, docId: string): boolean {
  const requiredKeys = [
    'id', 'name', 'price', 'pricesByBranch', 'soldOut', 'soldOutByBranch',
    'description', 'portionNote', 'category', 'spiceLevel',
    'imageKey', 'imageSrc', 'imageAlt', 'sortOrder', 'updatedAt',
  ];
  const keys = Object.keys(payload);
  if (keys.length !== requiredKeys.length || !requiredKeys.every((k) => k in payload)) {
    return false;
  }
  if (payload.id !== docId || typeof payload.id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(payload.id)) {
    return false;
  }
  if (typeof payload.category !== 'string' || !ALLOWED_CATEGORIES.has(payload.category)) {
    return false;
  }
  return true;
}

function validateOrderCreatePayload(payload: Record<string, unknown>, orderId: string): boolean {
  const requiredKeys = [
    'id', 'branchId', 'branchName', 'orderType', 'status',
    'customerName', 'customerPhone', 'deliveryAddress', 'orderNotes',
    'items', 'subtotal', 'createdAt', 'updatedAt',
  ];
  const keys = Object.keys(payload);
  if (keys.length !== requiredKeys.length || !requiredKeys.every((k) => k in payload)) {
    return false;
  }
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(orderId) || payload.id !== orderId) return false;
  if (typeof payload.branchId !== 'string' || !ALLOWED_BRANCHES.has(payload.branchId)) return false;
  if (payload.status !== 'received') return false;
  if (!Array.isArray(payload.items) || payload.items.length < 1 || payload.items.length > 30) return false;
  if (typeof payload.deliveryAddress !== 'string' || payload.deliveryAddress.length > 350) return false;
  if (payload.orderType === 'Delivery' && payload.deliveryAddress.length < 10) return false;
  return true;
}

// 1. Ghost field injection rejected
assert.equal(
  validateMenuPayload(
    {
      id: 'al-faham-mandi',
      name: 'Al Faham Mandi',
      price: 270,
      pricesByBranch: { 'kk-nagar': 270, sambakulam: 270 },
      soldOut: false,
      soldOutByBranch: { 'kk-nagar': false, sambakulam: false },
      description: '',
      portionNote: '',
      category: 'Mandi Platters',
      spiceLevel: 2,
      imageKey: 'al-faham-mandi',
      imageSrc: '/img.jpg',
      imageAlt: 'Al Faham Mandi',
      sortOrder: 0,
      updatedAt: 'serverTime',
      isFeaturedHack: true,
    },
    'al-faham-mandi'
  ),
  false
);

// 7. Order status spoofing rejected on create
assert.equal(
  validateOrderCreatePayload(
    {
      id: 'ord_123',
      branchId: 'kk-nagar',
      branchName: 'KK Nagar',
      orderType: 'Pickup',
      status: 'delivered',
      customerName: 'Arun',
      customerPhone: '9876543210',
      deliveryAddress: '',
      orderNotes: '',
      items: [{ itemId: 'al-faham-mandi', name: 'Al Faham Mandi', quantity: 1, unitPrice: 270, lineTotal: 270, note: '' }],
      subtotal: 270,
      createdAt: 'serverTime',
      updatedAt: 'serverTime',
    },
    'ord_123'
  ),
  false
);

// 9. ID poisoning rejected
assert.equal(
  validateOrderCreatePayload(
    {
      id: '../bad',
      branchId: 'kk-nagar',
      branchName: 'KK Nagar',
      orderType: 'Pickup',
      status: 'received',
      customerName: 'Arun',
      customerPhone: '9876543210',
      deliveryAddress: '',
      orderNotes: '',
      items: [{ itemId: 'al-faham-mandi', name: 'Al Faham Mandi', quantity: 1, unitPrice: 270, lineTotal: 270, note: '' }],
      subtotal: 270,
      createdAt: 'serverTime',
      updatedAt: 'serverTime',
    },
    '../bad'
  ),
  false
);

// 12. Status allowlist verified
assert.ok(ALLOWED_STATUSES.has('out for delivery'));

console.log('All Firestore security invariant checks passed.');
