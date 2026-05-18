import { IUnitOfWork, IProductRepository, ICategoryRepository, IOrderRepository, IUserRepository, ICouponRepository, IReviewRepository, IAddressRepository, IPaymentRepository, IReturnRepository, IWishlistRepository } from "../domain/interfaces";
import { Product, Category, Order, OrderItem, User, Coupon, Address, PaymentProfile, ReturnRequest, Wishlist } from "../domain/entities";
import db from "./database";
import { v4 as uuidv4 } from 'uuid';

export class ProductRepository implements IProductRepository {
  async getById(id: string): Promise<Product | null> {
    const row = await db('products').where({ id }).first();
    if (!row) return null;
    const product: Product = { ...row, images: JSON.parse(row.images), attributes: JSON.parse(row.attributes) };
    
    const stats = await db('reviews')
      .where({ productId: product.id })
      .select(db.raw('AVG(rating) as avgRating'), db.raw('COUNT(id) as count'))
      .first() as any;
    
    product.averageRating = stats?.avgRating || 0;
    product.reviewCount = stats?.count || 0;

    const variations = await db('product_variations').where({ productId: product.id });
    product.variations = variations.map(v => ({ ...v, attributes: JSON.parse(v.attributes) }));
    
    return product;
  }
  async list(filters?: { categoryId?: string; minPrice?: number; maxPrice?: number; minStock?: number }): Promise<Product[]> {
    const query = db('products');
    if (filters?.categoryId) query.where({ categoryId: filters.categoryId });
    if (filters?.minPrice !== undefined) query.where('price', '>=', filters.minPrice);
    if (filters?.maxPrice !== undefined) query.where('price', '<=', filters.maxPrice);
    if (filters?.minStock !== undefined) query.where('stockLevel', '>=', filters.minStock);
    
    const rows = await query.select();
    const products: Product[] = rows.map(row => ({ ...row, images: JSON.parse(row.images), attributes: JSON.parse(row.attributes) }));

    for (const product of products) {
      const stats = await db('reviews')
        .where({ productId: product.id })
        .select(db.raw('AVG(rating) as avgRating'), db.raw('COUNT(id) as count'))
        .first() as any;
      
      product.averageRating = stats?.avgRating || 0;
      product.reviewCount = stats?.count || 0;

      const variations = await db('product_variations').where({ productId: product.id });
      product.variations = variations.map(v => ({ ...v, attributes: JSON.parse(v.attributes) }));
    }

    return products;
  }
  async create(product: Product): Promise<void> {
    await db.transaction(async trx => {
      const { variations, ...productData } = product;
      await trx('products').insert({
        ...productData,
        images: JSON.stringify(product.images),
        attributes: JSON.stringify(product.attributes)
      });
      if (variations && variations.length > 0) {
        await trx('product_variations').insert(variations.map(v => ({
          ...v,
          attributes: JSON.stringify(v.attributes)
        })));
      }
    });
  }
  async update(product: Product): Promise<void> {
    await db.transaction(async trx => {
      const { variations, ...productData } = product;
      await trx('products').where({ id: product.id }).update({
        ...productData,
        images: JSON.stringify(product.images),
        attributes: JSON.stringify(product.attributes)
      });
      
      // Update variations: delete all and re-insert for simplicity in this prototype
      await trx('product_variations').where({ productId: product.id }).delete();
      if (variations && variations.length > 0) {
        await trx('product_variations').insert(variations.map(v => ({
          ...v,
          productId: product.id,
          attributes: JSON.stringify(v.attributes)
        })));
      }
    });
  }
  async bulkUpdateCategory(productIds: string[], categoryId: string): Promise<void> {
    await db('products').whereIn('id', productIds).update({ categoryId, updatedAt: new Date() });
  }
  async bulkApplyDiscount(productIds: string[], discountType: 'percentage' | 'fixed', discountValue: number): Promise<void> {
    const query = db('products').whereIn('id', productIds);
    if (discountType === 'percentage') {
      await query.update({
        price: db.raw('price * ?', [1 - discountValue / 100]),
        updatedAt: new Date()
      });
    } else {
      await query.update({
        price: db.raw('MAX(0, price - ?)', [discountValue]),
        updatedAt: new Date()
      });
    }
  }
  async delete(id: string): Promise<void> {
    await db('products').where({ id }).delete();
  }
}

export class CategoryRepository implements ICategoryRepository {
  async getAll(): Promise<Category[]> {
    return db('categories').select();
  }
  async getById(id: string): Promise<Category | null> {
    return db('categories').where({ id }).first() || null;
  }
  async create(category: Omit<Category, 'id'>): Promise<string> {
    const id = uuidv4();
    await db('categories').insert({ id, ...category });
    return id;
  }
  async delete(id: string): Promise<void> {
    await db('categories').where({ id }).delete();
  }
}

export class OrderRepository implements IOrderRepository {
  async create(order: Order, items: OrderItem[]): Promise<string> {
    return await db.transaction(async trx => {
      await trx('orders').insert(order);
      await trx('order_items').insert(items);
      return order.id;
    });
  }
  async getById(id: string): Promise<Order | null> {
    return db('orders').where({ id }).first() || null;
  }
  async getByUserId(userId: string): Promise<Order[]> {
    const orders = await db('orders').where({ userId }).select().orderBy('createdAt', 'desc');
    const ordersWithItems: Order[] = [];

    for (const order of orders) {
      const items = await db('order_items')
        .where({ orderId: order.id })
        .join('products', 'order_items.productId', '=', 'products.id')
        .select('order_items.*', 'products.name as productName', 'products.images as productImages');
      
      ordersWithItems.push({
        ...order,
        items
      });
    }

    return ordersWithItems;
  }
  async updateStatus(orderId: string, status: string): Promise<void> {
    await db('orders').where({ id: orderId }).update({ status, updatedAt: new Date() });
  }
  async updateTracking(orderId: string, trackingNumber: string, trackingCarrier: string, trackingUrl?: string): Promise<void> {
    await db('orders').where({ id: orderId }).update({ 
      trackingNumber, 
      trackingCarrier, 
      trackingUrl,
      updatedAt: new Date() 
    });
  }
  async listAll(): Promise<Order[]> {
    const orders = await db('orders').select();
    const ordersWithItems: Order[] = [];

    for (const order of orders) {
      const items = await db('order_items')
        .where({ orderId: order.id })
        .join('products', 'order_items.productId', '=', 'products.id')
        .select('order_items.*', 'products.name as productName');
      
      ordersWithItems.push({
        ...order,
        items
      });
    }

    return ordersWithItems;
  }
}

export class UserRepository implements IUserRepository {
  async getById(id: string): Promise<User | null> {
    const row = await db('users').where({ id }).first();
    if (!row) return null;
    return { ...row, preferences: row.preferences ? JSON.parse(row.preferences) : undefined };
  }
  async getByEmail(email: string): Promise<User | null> {
    const row = await db('users').where({ email }).first();
    if (!row) return null;
    return { ...row, preferences: row.preferences ? JSON.parse(row.preferences) : undefined };
  }
  async create(user: User, passwordHash: string): Promise<void> {
    const { preferences, ...userData } = user;
    await db('users').insert({ 
      ...userData, 
      passwordHash,
      preferences: preferences ? JSON.stringify(preferences) : null
    });
  }
  async update(user: User): Promise<void> {
    const { preferences, ...userData } = user;
    await db('users').where({ id: user.id }).update({
      ...userData,
      preferences: preferences ? JSON.stringify(preferences) : null
    });
  }
  async updatePreferences(userId: string, preferences: any): Promise<void> {
    await db('users').where({ id: userId }).update({
      preferences: JSON.stringify(preferences)
    });
  }
  async listAll(): Promise<User[]> {
    const rows = await db('users').select('id', 'name', 'email', 'role', 'status', 'createdAt', 'preferences');
    return rows.map(r => ({ ...r, preferences: r.preferences ? JSON.parse(r.preferences) : undefined }));
  }
  async updateRole(id: string, role: string): Promise<void> {
    await db('users').where({ id }).update({ role });
  }
  async updateStatus(id: string, status: string): Promise<void> {
    await db('users').where({ id }).update({ status });
  }
  async delete(id: string): Promise<void> {
    await db('users').where({ id }).delete();
  }
}

export class AddressRepository implements IAddressRepository {
  async getByUserId(userId: string): Promise<Address[]> {
    return db('addresses').where({ userId }).select();
  }
  async create(address: Address): Promise<string> {
    await db('addresses').insert(address);
    return address.id;
  }
  async update(address: Address): Promise<void> {
    await db('addresses').where({ id: address.id }).update(address);
  }
  async delete(id: string): Promise<void> {
    await db('addresses').where({ id }).delete();
  }
  async setDefault(userId: string, addressId: string, type: 'Shipping' | 'Billing'): Promise<void> {
    await db.transaction(async trx => {
      await trx('addresses').where({ userId, type }).update({ isDefault: false });
      await trx('addresses').where({ id: addressId }).update({ isDefault: true });
    });
  }
}

export class PaymentRepository implements IPaymentRepository {
  async getByUserId(userId: string): Promise<PaymentProfile[]> {
    return db('payment_profiles').where({ userId }).select();
  }
  async create(profile: PaymentProfile): Promise<string> {
    await db('payment_profiles').insert(profile);
    return profile.id;
  }
  async delete(id: string): Promise<void> {
    await db('payment_profiles').where({ id }).delete();
  }
  async setDefault(userId: string, profileId: string): Promise<void> {
    await db.transaction(async trx => {
      await trx('payment_profiles').where({ userId }).update({ isDefault: false });
      await trx('payment_profiles').where({ id: profileId }).update({ isDefault: true });
    });
  }
}

export class ReturnRepository implements IReturnRepository {
  async create(request: ReturnRequest): Promise<string> {
    await db('returns').insert(request);
    return request.id;
  }
  async getById(id: string): Promise<ReturnRequest | null> {
    return db('returns').where({ id }).first() || null;
  }
  async getByOrderId(orderId: string): Promise<ReturnRequest[]> {
    return db('returns').where({ orderId }).select();
  }
  async updateStatus(id: string, status: string): Promise<void> {
    await db('returns').where({ id }).update({ status, processedAt: status === 'Approved' || status === 'Refunded' ? new Date() : null });
  }
}

export class EnhancedWishlistRepository implements IWishlistRepository {
  async add(userId: string, productId: string): Promise<void> {
    let wishlist = await db('wishlists').where({ userId, name: 'Default' }).first();
    if (!wishlist) {
      const id = uuidv4();
      await this.create({
        id,
        userId,
        name: 'Default',
        isPublic: false,
        createdAt: new Date(),
        items: []
      });
      wishlist = await db('wishlists').where({ id }).first();
    }
    await this.addItem(wishlist.id, {
      productId,
      priority: 'Medium',
      addedAt: new Date(),
      priceAtAddition: 0 // Ideally fetch product price
    });
  }
  async remove(userId: string, productId: string): Promise<void> {
    const list = await db('wishlists').where({ userId }).select('id');
    for (const l of list) {
      await this.removeItem(l.id, productId);
    }
  }
  async create(wishlist: Wishlist): Promise<string> {
    const { items, ...data } = wishlist;
    await db('wishlists').insert({ ...data, items: JSON.stringify(items) });
    return wishlist.id;
  }
  async delete(id: string): Promise<void> {
    await db('wishlists').where({ id }).delete();
  }
  async getByUserId(userId: string): Promise<Wishlist[]> {
    const rows = await db('wishlists').where({ userId }).select();
    return rows.map(r => ({ ...r, items: JSON.parse(r.items) }));
  }
  async getIdsByUserId(userId: string): Promise<string[]> {
    const lists = await this.getByUserId(userId);
    const ids = new Set<string>();
    lists.forEach(l => l.items.forEach(i => ids.add(i.productId)));
    return Array.from(ids);
  }
  async addItem(wishlistId: string, item: any): Promise<void> {
    const wishlist = await db('wishlists').where({ id: wishlistId }).first();
    if (!wishlist) return;
    const items = JSON.parse(wishlist.items);
    if (!items.find((i: any) => i.productId === item.productId)) {
      items.push(item);
      await db('wishlists').where({ id: wishlistId }).update({ items: JSON.stringify(items) });
    }
  }
  async removeItem(wishlistId: string, productId: string): Promise<void> {
    const wishlist = await db('wishlists').where({ id: wishlistId }).first();
    if (!wishlist) return;
    let items = JSON.parse(wishlist.items);
    items = items.filter((i: any) => i.productId !== productId);
    await db('wishlists').where({ id: wishlistId }).update({ items: JSON.stringify(items) });
  }
}

export class ReviewRepository implements IReviewRepository {
  async create(review: any): Promise<void> {
    await db('reviews').insert({ ...review, status: 'pending' });
  }
  async getByProductId(productId: string, onlyApproved = true): Promise<any[]> {
    const query = db('reviews').where({ productId });
    if (onlyApproved) query.where({ status: 'approved' });
    return query.orderBy('createdAt', 'desc');
  }
  async listAll(): Promise<any[]> {
    return db('reviews')
      .join('products', 'reviews.productId', '=', 'products.id')
      .select('reviews.*', 'products.name as productName')
      .orderBy('reviews.createdAt', 'desc');
  }
  async updateStatus(id: string, status: 'pending' | 'approved' | 'rejected', rejectionReason?: string): Promise<void> {
    await db('reviews').where({ id }).update({ status, rejectionReason });
  }
  async delete(id: string): Promise<void> {
    await db('reviews').where({ id }).delete();
  }
  async incrementHelpfulVotes(id: string): Promise<void> {
    await db('reviews').where({ id }).increment('helpfulVotes', 1);
  }
}

export class CouponRepository implements ICouponRepository {
  async listAll(): Promise<Coupon[]> {
    return db('coupons').select();
  }
  async getById(id: string): Promise<Coupon | null> {
    return db('coupons').where({ id }).first() || null;
  }
  async getByCode(code: string): Promise<Coupon | null> {
    return db('coupons').where({ code }).first() || null;
  }
  async create(coupon: Coupon): Promise<void> {
    await db('coupons').insert(coupon);
  }
  async update(coupon: Coupon): Promise<void> {
    await db('coupons').where({ id: coupon.id }).update(coupon);
  }
  async delete(id: string): Promise<void> {
    await db('coupons').where({ id }).delete();
  }
}

export class UnitOfWork implements IUnitOfWork {
  public products = new ProductRepository();
  public categories = new CategoryRepository();
  public orders = new OrderRepository();
  public users = new UserRepository();
  public reviews = new ReviewRepository();
  public wishlist = new EnhancedWishlistRepository();
  public coupons = new CouponRepository();
  public addresses = new AddressRepository();
  public payments = new PaymentRepository();
  public returns = new ReturnRepository();

  async commit(): Promise<void> {
    // Knex handles most things via individual transactions where needed
  }
  async rollback(): Promise<void> {
    // Handled by knex transaction if passed around, but for simple app we'll stick to basic implementation
  }
}
