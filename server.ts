import express from 'express';
import path from 'path';
import http from 'http';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import { v4 as uuidv4 } from 'uuid';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db, { initializeDatabase } from './src/infrastructure/database';
import { UnitOfWork } from './src/infrastructure/repositories';
import { User, Address } from './src/domain/entities';
import { mediator } from './src/application/dispatcher';
import './src/application/handlers';
import { GetProductsQuery, AddProductHandler } from './src/application/handlers';
import { CreateOrderCommand, AddProductCommand, UpdateProductCommand, DeleteProductCommand, BulkUpdateCategoryCommand, BulkApplyDiscountCommand, ListAllOrdersQuery, UpdateOrderStatusCommand, ListAllCouponsQuery, CreateCouponCommand, UpdateCouponCommand, DeleteCouponCommand } from './src/application/commands';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-dev';

// Auth Middleware
const authenticate = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      (req as any).user = decoded;
    } catch (err) {
      // Token invalid or expired
    }
  }
  next();
};

let razorpayInstance: Razorpay | null = null;
const getRazorpay = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  
  if (!key_id || !key_secret) {
    return null;
  }
  
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({ key_id, key_secret });
  }
  return razorpayInstance;
};

const authorize = (roles: string[]) => {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!(req as any).user || !roles.includes((req as any).user.role)) {
      return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
    }
    next();
  };
};

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server);
  const PORT = 3000;
  const uow = new UnitOfWork();

  (global as any).io = io; // Make io globally accessible for handlers

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    
    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  await initializeDatabase();
  console.log('Database initialized');

  app.use(express.json());
  app.use(authenticate);

  // Auth Routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password, role = 'Customer' } = req.body;
      const cleanEmail = email?.trim().toLowerCase();
      const existingUser = await uow.users.getByEmail(cleanEmail);
      if (existingUser) return res.status(400).json({ error: 'Email already registered' });

      const id = uuidv4();
      const passwordHash = await bcrypt.hash(password?.trim(), 10);
      const user: User = { 
        id, 
        name, 
        email: cleanEmail, 
        role, 
        createdAt: new Date(),
        mfaEnabled: false,
        status: 'Enabled'
      };
      await uow.users.create(user, passwordHash);

      const token = jwt.sign({ id, name, role, email }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      const cleanEmail = email?.trim().toLowerCase();
      const userRow = await db('users').where({ email: cleanEmail }).first();
      if (!userRow) return res.status(401).json({ error: 'Invalid credentials' });

      const isValid = await bcrypt.compare(password?.trim(), userRow.passwordHash);
      if (!isValid) return res.status(401).json({ error: 'Invalid credentials' });

      const user = { id: userRow.id, name: userRow.name, role: userRow.role, email: userRow.email };
      const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/auth/me', async (req, res) => {
    if (!(req as any).user) return res.status(401).json({ error: 'Not authenticated' });
    res.json((req as any).user);
  });

  // AI & Insights Routes
  app.post('/api/ai/suggest-description', authorize(['Admin']), async (req, res) => {
    try {
      const { name, category, attributes } = req.body;
      const { geminiService } = await import('./src/services/geminiService');
      const description = await geminiService.generateProductDescription(name, category, attributes);
      res.json({ description });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/ai/admin-insights', authorize(['Admin']), async (req, res) => {
    try {
      const products = await uow.products.list();
      const orders = await mediator.send(new ListAllOrdersQuery());
      const reviews = await uow.reviews.listAll();
      
      const { geminiService } = await import('./src/services/geminiService');
      const insights = await geminiService.getAdminInsights({ 
        products: products as any[], 
        orders: orders as any[], 
        reviews: reviews as any[] 
      });
      res.json(insights);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/ai/chat', authorize(['Admin']), async (req, res) => {
    try {
      const { messages, context } = req.body;
      const { geminiService } = await import('./src/services/geminiService');
      const response = await geminiService.chatWithAssistant(messages, context);
      res.json({ response });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/support/chat', async (req, res) => {
    try {
      const { messages } = req.body;
      const user = (req as any).user;
      
      const orders = user ? await uow.orders.getByUserId(user.id) : [];
      const products = await uow.products.list();
      
      const { geminiService } = await import('./src/services/geminiService');
      const response = await geminiService.chatWithCustomer(messages, {
        products: products as any[],
        orders: orders as any[],
        user
      });
      
      res.json({ response });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/ai/review-sentiment', authorize(['Admin']), async (req, res) => {
    try {
      const reviews = await uow.reviews.listAll();
      const { geminiService } = await import('./src/services/geminiService');
      const analysis = await geminiService.analyzeReviewSentiments(reviews);
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });


  // API Routes
  app.get('/api/products', async (req, res) => {
    try {
      const { categoryId, minPrice, maxPrice, minStock } = req.query;
      const products = await mediator.send(new GetProductsQuery(
        categoryId as string,
        minPrice ? parseFloat(minPrice as string) : undefined,
        maxPrice ? parseFloat(maxPrice as string) : undefined,
        minStock ? parseInt(minStock as string) : undefined
      ));
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/products', authorize(['Admin']), async (req, res) => {
    try {
      const { sku, name, description, price, stockLevel, categoryId, images, attributes, variations } = req.body;
      const id = await mediator.send(new AddProductCommand(
        sku, name, description, price, stockLevel, categoryId, images, attributes, variations
      ));
      res.json({ id });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put('/api/products/:id', authorize(['Admin']), async (req, res) => {
    try {
      const { sku, name, description, price, stockLevel, categoryId, images, attributes, variations } = req.body;
      await mediator.send(new UpdateProductCommand(
        req.params.id, sku, name, description, price, stockLevel, categoryId, images, attributes, variations
      ));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.delete('/api/products/:id', authorize(['Admin']), async (req, res) => {
    try {
      await mediator.send(new DeleteProductCommand(req.params.id));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put('/api/admin/products/bulk/category', authorize(['Admin']), async (req, res) => {
    try {
      const { productIds, categoryId } = req.body;
      await mediator.send(new BulkUpdateCategoryCommand(productIds, categoryId));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });
  
  app.put('/api/admin/products/bulk/discount', authorize(['Admin']), async (req, res) => {
    try {
      const { productIds, discountType, discountValue } = req.body;
      await mediator.send(new BulkApplyDiscountCommand(productIds, discountType, discountValue));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/admin/orders', authorize(['Admin']), async (req, res) => {
    try {
      const orders = await mediator.send(new ListAllOrdersQuery());
      res.json(orders);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/admin/coupons', authorize(['Admin']), async (req, res) => {
    try {
      const coupons = await mediator.send(new ListAllCouponsQuery());
      res.json(coupons);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/admin/coupons', authorize(['Admin']), async (req, res) => {
    try {
      const { code, discountType, discountValue, minOrderAmount, isActive, expiryDate } = req.body;
      await mediator.send(new CreateCouponCommand(code, discountType, discountValue, minOrderAmount, isActive, expiryDate));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put('/api/admin/coupons/:id', authorize(['Admin']), async (req, res) => {
    try {
      const { code, discountType, discountValue, minOrderAmount, isActive, expiryDate } = req.body;
      await mediator.send(new UpdateCouponCommand(req.params.id, code, discountType, discountValue, minOrderAmount, isActive, expiryDate));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.delete('/api/admin/coupons/:id', authorize(['Admin']), async (req, res) => {
    try {
      await mediator.send(new DeleteCouponCommand(req.params.id));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });
  
  app.put('/api/admin/orders/:id/status', authorize(['Admin']), async (req, res) => {
    try {
      const { status } = req.body;
      await mediator.send(new UpdateOrderStatusCommand(req.params.id, status));
      
      // Simulate Notification
      console.log(`[NOTIFICATION] Order ${req.params.id} status updated to ${status}. Sending Email/SMS to customer.`);
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put('/api/admin/orders/:id/tracking', authorize(['Admin']), async (req, res) => {
    try {
      const { trackingNumber, trackingCarrier, trackingUrl } = req.body;
      const { UpdateOrderTrackingCommand } = await import('./src/application/commands');
      await mediator.send(new UpdateOrderTrackingCommand(req.params.id, trackingNumber, trackingCarrier, trackingUrl));
      
      // Simulate Notification
      console.log(`[NOTIFICATION] Tracking info added to Order ${req.params.id}. Number: ${trackingNumber}. Sending Email/SMS.`);
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/admin/orders/:id/notify', authorize(['Admin']), async (req, res) => {
    try {
      const order = await uow.orders.getById(req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });

      // In a real app, you'd fetch the user's email/phone here
      const user = await uow.users.getById(order.userId);
      const userEmail = user?.email || 'customer@example.com';
      const userPhone = user?.phone || 'Not Provided';

      console.log(`[ADMIN TRIGGERED NOTIFICATION] Resending Order Confirmation for Order ${req.params.id}`);
      console.log(`[EMAIL] To: ${userEmail} | Subject: Order Confirmation #${order.id.slice(0, 8)}`);
      console.log(`[SMS] To: ${userPhone} | Message: Your order #${order.id.slice(0, 8)} has been confirmed at OmniCommerce.`);

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/admin/products/bulk/upload', authorize(['Admin']), async (req, res) => {
    try {
      const products = req.body; // Array of products
      if (!Array.isArray(products)) throw new Error("Expected an array of products");
      
      for (const p of products) {
        await mediator.send(new AddProductCommand(
          p.sku, p.name, p.description, p.price, p.stockLevel, p.categoryId, p.images || [], p.attributes || {}, p.variations
        ));
      }
      res.json({ success: true, count: products.length });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });
  
  app.get('/api/categories', async (req, res) => {
    try {
      const categories = await uow.categories.getAll();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/categories', authorize(['Admin']), async (req, res) => {
    try {
      const { name } = req.body;
      const id = await uow.categories.create({ name });
      res.json({ id });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.delete('/api/categories/:id', authorize(['Admin']), async (req, res) => {
    try {
      await uow.categories.delete(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/orders', async (req, res) => {
    try {
      const { items, shippingAddress } = req.body;
      const userId = (req as any).user.id;
      const orderId = await mediator.send(new CreateOrderCommand(userId, items, shippingAddress)) as string;
      
      // Fetch order details for notification
      const order = await uow.orders.getById(orderId);
      const deliveryTimeframe = "3-5 Business Days";
      
      // Simulate Notification
      const userEmail = (req as any).user?.email || 'customer@example.com';
      const userPhone = (req as any).user?.phone || 'Not Provided';
      console.log(`[EMAIL NOTIFICATION] Order Confirmation Sent to ${userEmail}`);
      console.log(`Subject: Your OmniCommerce Order #${orderId.slice(0, 8)} has been placed!`);
      console.log(`[SMS NOTIFICATION] To: ${userPhone} | Message: Your order #${orderId.slice(0, 8)} has been successfully placed at OmniCommerce. Expected delivery: ${deliveryTimeframe}.`);
      console.log(`Details: 
        Amount: ₹${order?.totalAmount}
        Address: ${shippingAddress}
        Expected Delivery: ${deliveryTimeframe}
        Tracking will be available once dispatched.`);

      res.json({ orderId, deliveryTimeframe });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/orders', async (req, res) => {
    try {
      const userId = (req as any).user.id;
      const orders = await uow.orders.getByUserId(userId);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put('/api/profile', async (req, res) => {
    try {
      const userId = (req as any).user.id;
      const { name, phone, language, currency } = req.body;
      const user = await uow.users.getById(userId);
      if (!user) return res.status(404).json({ error: 'User not found' });

      const updatedUser: User = {
        ...user,
        name: name || user.name,
        phone: phone || user.phone,
        language: language || user.language,
        currency: currency || user.currency,
      };

      await uow.users.update(updatedUser);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/addresses', async (req, res) => {
    try {
      const userId = (req as any).user.id;
      const addresses = await uow.addresses.getByUserId(userId);
      res.json(addresses);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/addresses', async (req, res) => {
    try {
      const userId = (req as any).user.id;
      const { fullName, street, city, state, postalCode, country, isDefault, type = 'Shipping' } = req.body;
      
      const address: Address = {
        id: uuidv4(),
        userId,
        type,
        isDefault: isDefault || false,
        fullName,
        street,
        city,
        state,
        postalCode,
        country,
        createdAt: new Date()
      };

      if (address.isDefault) {
        await uow.addresses.setDefault(userId, address.id, address.type);
      }
      
      await uow.addresses.create(address);
      res.json(address);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.delete('/api/addresses/:id', async (req, res) => {
    try {
      const userId = (req as any).user.id;
      // In a real app we should check if address belongs to user
      await uow.addresses.delete(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put('/api/addresses/:id/default', async (req, res) => {
    try {
      const userId = (req as any).user.id;
      const { type } = req.body;
      await uow.addresses.setDefault(userId, req.params.id, type || 'Shipping');
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Amazon Features: Product Details, Reviews, Wishlist
  app.get('/api/products/:id', async (req, res) => {
    try {
      const product = await uow.products.getById(req.params.id);
      if (!product) return res.status(404).json({ error: 'Product not found' });
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/products/:id/reviews', async (req, res) => {
    try {
      const reviews = await uow.reviews.getByProductId(req.params.id, true);
      res.json(reviews);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/admin/reviews', authorize(['Admin']), async (req, res) => {
    try {
      const reviews = await uow.reviews.listAll();
      res.json(reviews);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/admin/users', authorize(['Admin']), async (req, res) => {
    try {
      const users = await uow.users.listAll();
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put('/api/admin/users/:id/role', authorize(['Admin']), async (req, res) => {
    try {
      const { role } = req.body;
      await uow.users.updateRole(req.params.id, role);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put('/api/admin/users/:id/status', authorize(['Admin']), async (req, res) => {
    try {
      const { status } = req.body;
      await uow.users.updateStatus(req.params.id, status);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.delete('/api/admin/users/:id', authorize(['Admin']), async (req, res) => {
    try {
      if ((req as any).user.id === req.params.id) {
        return res.status(400).json({ error: 'Cannot delete current admin session' });
      }
      await uow.users.delete(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put('/api/admin/users/:id', authorize(['Admin']), async (req, res) => {
    try {
      const { name, email, role, status } = req.body;
      const user = await uow.users.getById(req.params.id);
      if (!user) return res.status(404).json({ error: 'User not found' });

      const updatedUser: User = {
        ...user,
        name: name || user.name,
        email: email || user.email,
        role: role || user.role,
        status: status || user.status,
      };

      await uow.users.update(updatedUser);
      res.json({ success: true, user: updatedUser });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put('/api/admin/reviews/:id/status', authorize(['Admin']), async (req, res) => {
    try {
      const { status, rejectionReason } = req.body;
      await uow.reviews.updateStatus(req.params.id, status, rejectionReason);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.delete('/api/admin/reviews/:id', authorize(['Admin']), async (req, res) => {
    try {
      await uow.reviews.delete(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/products/:id/reviews', async (req, res) => {
    try {
      const { rating, comment } = req.body;
      const userId = (req as any).user.id;
      const userName = (req as any).user.name;
      await uow.reviews.create({
        id: uuidv4(),
        productId: req.params.id,
        userId,
        userName,
        rating,
        comment,
        createdAt: new Date()
      });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/wishlist', async (req, res) => {
    try {
      const userId = (req as any).user.id;
      const productIds = await uow.wishlist.getIdsByUserId(userId);
      res.json(productIds);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/wishlist/:productId', async (req, res) => {
    try {
      const userId = (req as any).user.id;
      await uow.wishlist.add(userId, req.params.productId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.delete('/api/wishlist/:productId', async (req, res) => {
    try {
      const userId = (req as any).user.id;
      await uow.wishlist.remove(userId, req.params.productId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Razorpay Payment Routes
  app.get('/api/payments/config', (req, res) => {
    res.json({ keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_demo' });
  });

  app.post('/api/payments/create-order', async (req, res) => {
    try {
      const { amount, currency = 'INR' } = req.body;
      const razorpay = getRazorpay();
      
      if (!razorpay) {
        // Return a mock order if Razorpay is not configured
        return res.json({ 
          id: `demo_order_${uuidv4().substring(0, 8)}`,
          amount: Math.round(amount * 100),
          currency,
          demoMode: true 
        });
      }
      
      const options = {
        amount: Math.round(amount * 100), // amount in the smallest currency unit
        currency,
        receipt: `receipt_${uuidv4().substring(0, 8)}`,
      };
      
      const order = await razorpay.orders.create(options);
      res.json(order);
    } catch (error) {
      console.error('Razorpay Order Error:', error);
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/payments/verify', async (req, res) => {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature, demoMode } = req.body;
      
      if (demoMode) {
        return res.json({ success: true, message: 'Demo verification successful' });
      }

      const secret = process.env.RAZORPAY_KEY_SECRET;
      
      if (!secret) return res.status(500).json({ error: 'Server configuration error' });
      
      const body = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac("sha256", secret)
        .update(body.toString())
        .digest("hex");
        
      if (expectedSignature === razorpay_signature) {
        res.json({ success: true });
      } else {
        res.status(400).json({ success: false, error: 'Signature verification failed' });
      }
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Vite Middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
