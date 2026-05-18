import knex from 'knex';
import path from 'path';
import bcrypt from 'bcryptjs';

const db = knex({
  client: 'sqlite3',
  connection: {
    filename: path.join(process.cwd(), 'ecommerce.sqlite'),
  },
  useNullAsDefault: true,
});

export async function initializeDatabase() {
  const hasProducts = await db.schema.hasTable('products');
  if (!hasProducts) {
    await db.schema.createTable('products', (table) => {
      table.string('id').primary();
      table.string('sku').unique();
      table.string('name');
      table.text('description');
      table.decimal('price');
      table.integer('stockLevel');
      table.string('categoryId');
      table.text('images'); // JSON stringified array
      table.text('attributes'); // JSON stringified object
      table.timestamp('createdAt').defaultTo(db.fn.now());
    });
  }

  const hasVariations = await db.schema.hasTable('product_variations');
  if (!hasVariations) {
    await db.schema.createTable('product_variations', (table) => {
      table.string('id').primary();
      table.string('productId').references('products.id').onDelete('CASCADE');
      table.string('sku').unique();
      table.string('name');
      table.decimal('price');
      table.integer('stockLevel');
      table.text('attributes'); // JSON stringified object
    });
  }

  const hasCategories = await db.schema.hasTable('categories');
  if (!hasCategories) {
    await db.schema.createTable('categories', (table) => {
      table.string('id').primary();
      table.string('name');
      table.string('description');
      table.string('parentId');
    });
  }

  const hasUsers = await db.schema.hasTable('users');
  if (!hasUsers) {
    await db.schema.createTable('users', (table) => {
      table.string('id').primary();
      table.string('name');
      table.string('email').unique();
      table.string('phone');
      table.string('passwordHash');
      table.string('role');
      table.string('language').defaultTo('en');
      table.string('currency').defaultTo('USD');
      table.boolean('mfaEnabled').defaultTo(false);
      table.timestamp('lastPasswordChangeDate');
      table.string('status').defaultTo('Active');
      table.text('preferences'); // JSON AI preferences
      table.timestamp('createdAt').defaultTo(db.fn.now());
    });
  } else {
    // Add missing columns to existing users table
    const columns = await db('users').columnInfo();
    if (!columns.phone) await db.schema.table('users', (t) => t.string('phone'));
    if (!columns.language) await db.schema.table('users', (t) => t.string('language').defaultTo('en'));
    if (!columns.currency) await db.schema.table('users', (t) => t.string('currency').defaultTo('USD'));
    if (!columns.mfaEnabled) await db.schema.table('users', (t) => t.boolean('mfaEnabled').defaultTo(false));
    if (!columns.lastPasswordChangeDate) await db.schema.table('users', (t) => t.timestamp('lastPasswordChangeDate'));
    if (!columns.status) await db.schema.table('users', (t) => t.string('status').defaultTo('Active'));
    if (!columns.preferences) await db.schema.table('users', (t) => t.text('preferences'));
  }

  const hasAddresses = await db.schema.hasTable('addresses');
  if (!hasAddresses) {
    await db.schema.createTable('addresses', (table) => {
      table.string('id').primary();
      table.string('userId').references('users.id').onDelete('CASCADE');
      table.string('type'); // Shipping, Billing
      table.boolean('isDefault').defaultTo(false);
      table.string('fullName');
      table.string('street');
      table.string('city');
      table.string('state');
      table.string('postalCode');
      table.string('country');
      table.timestamp('createdAt').defaultTo(db.fn.now());
    });
  }

  const hasPaymentProfiles = await db.schema.hasTable('payment_profiles');
  if (!hasPaymentProfiles) {
    await db.schema.createTable('payment_profiles', (table) => {
      table.string('id').primary();
      table.string('userId').references('users.id').onDelete('CASCADE');
      table.boolean('isDefault').defaultTo(false);
      table.string('cardType');
      table.string('last4');
      table.string('expiryDate');
      table.string('token');
      table.string('gatewayProvider');
      table.timestamp('createdAt').defaultTo(db.fn.now());
    });
  }

  const hasReturns = await db.schema.hasTable('returns');
  if (!hasReturns) {
    await db.schema.createTable('returns', (table) => {
      table.string('id').primary();
      table.string('orderId').references('orders.id').onDelete('CASCADE');
      table.string('userId').references('users.id').onDelete('CASCADE');
      table.string('productId');
      table.string('reasonCode');
      table.string('returnMethod');
      table.string('trackingId');
      table.string('status');
      table.timestamp('createdAt').defaultTo(db.fn.now());
      table.timestamp('processedAt');
    });
  }

  const hasWishlists = await db.schema.hasTable('wishlists');
  if (!hasWishlists) {
    await db.schema.createTable('wishlists', (table) => {
      table.string('id').primary();
      table.string('userId').references('users.id').onDelete('CASCADE');
      table.string('name');
      table.boolean('isPublic').defaultTo(false);
      table.text('items'); // JSON Array
      table.timestamp('createdAt').defaultTo(db.fn.now());
    });
  }

  const hasOrders = await db.schema.hasTable('orders');
  if (!hasOrders) {
    await db.schema.createTable('orders', (table) => {
      table.string('id').primary();
      table.string('userId');
      table.decimal('totalAmount');
      table.string('status');
      table.string('shippingAddress');
      table.string('trackingNumber');
      table.string('trackingCarrier');
      table.string('trackingUrl');
      table.timestamp('createdAt').defaultTo(db.fn.now());
      table.timestamp('updatedAt').defaultTo(db.fn.now());
    });
  } else {
    const hasTracking = await db.schema.hasColumn('orders', 'trackingNumber');
    if (!hasTracking) {
      await db.schema.table('orders', (table) => {
        table.string('trackingNumber');
        table.string('trackingCarrier');
        table.string('trackingUrl');
      });
    }
  }

  const hasOrderItems = await db.schema.hasTable('order_items');
  if (!hasOrderItems) {
    await db.schema.createTable('order_items', (table) => {
      table.string('id').primary();
      table.string('orderId').references('orders.id');
      table.string('productId');
      table.integer('quantity');
      table.decimal('unitPrice');
    });
  }

  const hasReviews = await db.schema.hasTable('reviews');
  if (!hasReviews) {
    await db.schema.createTable('reviews', (table) => {
      table.string('id').primary();
      table.string('productId').references('products.id');
      table.string('userId');
      table.string('userName');
      table.integer('rating');
      table.text('comment');
      table.string('status').defaultTo('pending'); // pending, approved, rejected
      table.boolean('isVerifiedPurchase').defaultTo(false);
      table.integer('helpfulVotes').defaultTo(0);
      table.timestamp('createdAt').defaultTo(db.fn.now());
    });
  } else {
    const columns = await db('reviews').columnInfo();
    if (!columns.isVerifiedPurchase) await db.schema.table('reviews', (t) => t.boolean('isVerifiedPurchase').defaultTo(false));
    if (!columns.helpfulVotes) await db.schema.table('reviews', (t) => t.integer('helpfulVotes').defaultTo(0));
    if (!columns.rejectionReason) await db.schema.table('reviews', (t) => t.string('rejectionReason'));
  }

  const hasWishlist = await db.schema.hasTable('wishlist');
  if (!hasWishlist) {
    await db.schema.createTable('wishlist', (table) => {
      table.string('userId');
      table.string('productId').references('products.id');
      table.primary(['userId', 'productId']);
    });
  }

  const hasCoupons = await db.schema.hasTable('coupons');
  if (!hasCoupons) {
    await db.schema.createTable('coupons', (table) => {
      table.string('id').primary();
      table.string('code').unique();
      table.string('discountType'); // percentage, fixed
      table.decimal('discountValue');
      table.decimal('minOrderAmount');
      table.boolean('isActive').defaultTo(true);
      table.timestamp('expiryDate');
      table.timestamp('createdAt').defaultTo(db.fn.now());
    });
  }

  // Seed default users if missing or ensure credentials match
  const passwordHash = await bcrypt.hash('password123', 10);
  
  const adminUser = await db('users').where({ email: 'admin@nexus.com' }).first();
  if (!adminUser) {
    await db('users').insert({
      id: 'admin-1',
      name: 'System Admin',
      email: 'admin@nexus.com',
      passwordHash,
      role: 'Admin'
    });
  } else {
    await db('users').where({ email: 'admin@nexus.com' }).update({ passwordHash });
  }

  const normalUser = await db('users').where({ email: 'user@nexus.com' }).first();
  if (!normalUser) {
    await db('users').insert({
      id: 'user-1',
      name: 'Nexus Explorer',
      email: 'user@nexus.com',
      passwordHash,
      role: 'Customer'
    });
  } else {
    await db('users').where({ email: 'user@nexus.com' }).update({ passwordHash });
  }

  // Seed initial data if empty
  const categoriesCount = await db('categories').count('id as count').first();
  if (categoriesCount && (categoriesCount as any).count === 0) {
    await db('categories').insert([
      { id: 'cat-1', name: 'Electronics', description: 'Gadgets and gear' },
      { id: 'cat-2', name: 'Fashion', description: 'Apparel and accessories' },
      { id: 'cat-3', name: 'Home & Living', description: 'Furniture and decor' },
    ]);

    await db('products').insert([
      {
        id: 'prod-1',
        sku: 'ELE-PHN-01',
        name: 'Nexus Phone Pro',
        description: 'An elite smartphone for power users.',
        price: 999.99,
        stockLevel: 50,
        categoryId: 'cat-1',
        images: JSON.stringify(['https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=800']),
        attributes: JSON.stringify({ color: 'Space Gray', storage: '256GB' }),
      },
      {
        id: 'prod-2',
        sku: 'FAS-TEE-02',
        name: 'Minimalist Cotton Tee',
        description: 'Premium organic cotton t-shirt.',
        price: 29.99,
        stockLevel: 200,
        categoryId: 'cat-2',
        images: JSON.stringify(['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=800']),
        attributes: JSON.stringify({ color: 'Off-White', size: 'L' }),
      },
    ]);
  }
}

export default db;
