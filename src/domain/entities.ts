/**
 * Domain Entities
 */

export enum OrderStatus {
  Pending = 'Pending',
  Processing = 'Processing',
  Shipped = 'Shipped',
  Delivered = 'Delivered',
  Cancelled = 'Cancelled'
}

export enum UserRole {
  Admin = 'Admin',
  Customer = 'Customer',
  Support = 'Support'
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  language?: string;
  currency?: string;
  mfaEnabled: boolean;
  lastPasswordChangeDate?: Date;
  status: 'Enabled' | 'Disabled';
  createdAt: Date;
  preferences?: AIPreferenceProfile;
}

export interface AIPreferenceProfile {
  preferredCategories: string[];
  styleTags: string[];
  highAffinityBrands: string[];
  priceSensitivityTier: 'Low' | 'Medium' | 'High';
  computedAt: Date;
}

export interface Address {
  id: string;
  userId: string;
  type: 'Shipping' | 'Billing';
  isDefault: boolean;
  fullName: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  createdAt: Date;
}

export interface PaymentProfile {
  id: string;
  userId: string;
  isDefault: boolean;
  cardType: string;
  last4: string;
  expiryDate: string; // MM/YY
  token: string;
  gatewayProvider: string;
  createdAt: Date;
}

export interface Wishlist {
  id: string;
  userId: string;
  name: string;
  isPublic: boolean;
  createdAt: Date;
  items: WishlistItem[];
}

export interface WishlistItem {
  productId: string;
  addedAt: Date;
  priceAtAddition: number;
  priority: 'Low' | 'Medium' | 'High';
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
}

export interface ProductVariation {
  id: string;
  productId: string;
  sku: string;
  name: string; // e.g., "Red / XL"
  price: number;
  stockLevel: number;
  attributes: Record<string, any>; // { color: 'Red', size: 'XL' }
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  price: number;
  stockLevel: number;
  categoryId: string;
  images: string[];
  attributes: Record<string, any>;
  variations?: ProductVariation[];
  createdAt: Date;
  averageRating?: number;
  reviewCount?: number;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  isVerifiedPurchase: boolean;
  helpfulVotes: number;
  rejectionReason?: string;
  createdAt: Date;
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  userId: string;
  productId: string;
  reasonCode: string;
  returnMethod: string;
  trackingId?: string;
  status: 'Initiated' | 'ItemReceived' | 'Approved' | 'Refunded' | 'Rejected';
  createdAt: Date;
  processedAt?: Date;
}

export interface Order {
  id: string;
  userId: string;
  totalAmount: number;
  status: OrderStatus;
  shippingAddress: string;
  createdAt: Date;
  updatedAt: Date;
  items?: (OrderItem & { productName?: string })[];
  trackingNumber?: string;
  trackingCarrier?: string;
  trackingUrl?: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface CartItem {
  productId: string;
  quantity: number;
  product?: Product; // For UI convenience
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  isActive: boolean;
  expiryDate?: Date;
  createdAt: Date;
}
