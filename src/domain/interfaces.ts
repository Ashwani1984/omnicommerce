import { Address, Category, Coupon, Order, OrderItem, PaymentProfile, Product, ReturnRequest, Review, User, Wishlist } from "./entities";

export interface ProductFilters {
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  minStock?: number;
}

export interface IProductRepository {
  getById(id: string): Promise<Product | null>;
  list(filters?: ProductFilters): Promise<Product[]>;
  create(product: Product): Promise<void>;
  update(product: Product): Promise<void>;
  bulkUpdateCategory(productIds: string[], categoryId: string): Promise<void>;
  bulkApplyDiscount(productIds: string[], discountType: 'percentage' | 'fixed', discountValue: number): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface ICategoryRepository {
  getAll(): Promise<Category[]>;
  getById(id: string): Promise<Category | null>;
  create(category: Omit<Category, 'id'>): Promise<string>;
  delete(id: string): Promise<void>;
}

export interface IOrderRepository {
  create(order: Order, items: OrderItem[]): Promise<string>;
  getById(id: string): Promise<Order | null>;
  getByUserId(userId: string): Promise<Order[]>;
  updateStatus(orderId: string, status: string): Promise<void>;
  updateTracking(orderId: string, trackingNumber: string, trackingCarrier: string, trackingUrl?: string): Promise<void>;
  listAll(): Promise<Order[]>;
}

export interface IUserRepository {
  getById(id: string): Promise<User | null>;
  getByEmail(email: string): Promise<User | null>;
  create(user: User, passwordHash: string): Promise<void>;
  update(user: User): Promise<void>;
  updatePreferences(userId: string, preferences: any): Promise<void>;
  listAll(): Promise<User[]>;
  updateRole(id: string, role: string): Promise<void>;
  updateStatus(id: string, status: string): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface IAddressRepository {
  getByUserId(userId: string): Promise<Address[]>;
  create(address: Address): Promise<string>;
  update(address: Address): Promise<void>;
  delete(id: string): Promise<void>;
  setDefault(userId: string, addressId: string, type: 'Shipping' | 'Billing'): Promise<void>;
}

export interface IPaymentRepository {
  getByUserId(userId: string): Promise<PaymentProfile[]>;
  create(profile: PaymentProfile): Promise<string>;
  delete(id: string): Promise<void>;
  setDefault(userId: string, profileId: string): Promise<void>;
}

export interface IReturnRepository {
  create(request: ReturnRequest): Promise<string>;
  getById(id: string): Promise<ReturnRequest | null>;
  getByOrderId(orderId: string): Promise<ReturnRequest[]>;
  updateStatus(id: string, status: string): Promise<void>;
}

export interface IWishlistRepository {
  add(userId: string, productId: string): Promise<void>;
  remove(userId: string, productId: string): Promise<void>;
  getByUserId(userId: string): Promise<Wishlist[]>;
  getIdsByUserId(userId: string): Promise<string[]>;
  create(wishlist: Wishlist): Promise<string>;
  delete(id: string): Promise<void>;
  addItem(wishlistId: string, item: any): Promise<void>;
  removeItem(wishlistId: string, productId: string): Promise<void>;
}

export interface IReviewRepository {
  create(review: any): Promise<void>;
  getByProductId(productId: string): Promise<any[]>;
  listAll(): Promise<any[]>;
  updateStatus(id: string, status: 'pending' | 'approved' | 'rejected', rejectionReason?: string): Promise<void>;
  delete(id: string): Promise<void>;
  incrementHelpfulVotes(id: string): Promise<void>;
}

export interface ICouponRepository {
  listAll(): Promise<Coupon[]>;
  getById(id: string): Promise<Coupon | null>;
  getByCode(code: string): Promise<Coupon | null>;
  create(coupon: Coupon): Promise<void>;
  update(coupon: Coupon): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface IUnitOfWork {
  products: IProductRepository;
  categories: ICategoryRepository;
  orders: IOrderRepository;
  users: IUserRepository;
  reviews: IReviewRepository;
  wishlist: IWishlistRepository;
  coupons: ICouponRepository;
  addresses: IAddressRepository;
  payments: IPaymentRepository;
  returns: IReturnRepository;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}
