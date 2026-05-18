import { IRequestHandler, mediator, IRequest } from "./dispatcher";
import { AddAddressCommand, AddCardCommand, AddProductCommand, AddToWishlistCommand, BulkApplyDiscountCommand, BulkUpdateCategoryCommand, CreateCouponCommand, CreateOrderCommand, CreateReturnRequestCommand, CreateWishlistCommand, DeleteCouponCommand, DeleteProductCommand, DeleteReviewCommand, ListAllCouponsQuery, ListAllOrdersQuery, ListAllReviewsQuery, SubmitReviewCommand, ToggleDefaultAddressCommand, UpdateAIPreferencesCommand, UpdateCouponCommand, UpdateOrderTrackingCommand, UpdateProductCommand, UpdateProfileCommand, UpdateReviewStatusCommand, UpdateOrderStatusCommand, VoteReviewHelpfulCommand } from "./commands";
import { UnitOfWork } from "../infrastructure/repositories";
import { Order, OrderItem, OrderStatus } from "../domain/entities";
import { v4 as uuidv4 } from 'uuid';

const uow = new UnitOfWork();

export class CreateOrderHandler implements IRequestHandler<CreateOrderCommand, string> {
  async handle(request: CreateOrderCommand): Promise<string> {
    const orderId = uuidv4();
    const order: Order = {
      id: orderId,
      userId: request.userId,
      status: OrderStatus.Pending,
      shippingAddress: request.shippingAddress,
      totalAmount: 0, // Will calculate below
      createdAt: new Date(),
      updatedAt: new Date()
    };

    let totalAmount = 0;
    const orderItems: OrderItem[] = [];

    for (const item of request.items) {
      const product = await uow.products.getById(item.productId);
      if (!product) throw new Error(`Product ${item.productId} not found`);
      if (product.stockLevel < item.quantity) throw new Error(`Insufficient stock for ${product.name}`);

      const unitPrice = product.price;
      const subtotal = unitPrice * item.quantity;
      totalAmount += subtotal;

      orderItems.push({
        id: uuidv4(),
        orderId,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice
      });

      // Update stock (simple implementation, ideally via Unit of Work transaction)
      product.stockLevel -= item.quantity;
      await uow.products.update(product);
    }

    order.totalAmount = totalAmount;
    const result = await uow.orders.create(order, orderItems);

    // Emit stock updates for all items in the order
    const io = (global as any).io;
    if (io) {
      for (const item of orderItems) {
        const product = await uow.products.getById(item.productId);
        if (product) {
          io.emit('product:stock_update', {
            productId: product.id,
            stockLevel: product.stockLevel
          });

          if (product.stockLevel < 5) {
            io.emit('admin:low_stock_notification', {
              productId: product.id,
              name: product.name,
              stockLevel: product.stockLevel
            });
          }
        }
      }
    }

    return result;
  }
}

export class UpdateOrderStatusHandler implements IRequestHandler<UpdateOrderStatusCommand, void> {
  async handle(request: UpdateOrderStatusCommand): Promise<void> {
    await uow.orders.updateStatus(request.orderId, request.status);
  }
}

export class UpdateOrderTrackingHandler implements IRequestHandler<UpdateOrderTrackingCommand, void> {
  async handle(request: UpdateOrderTrackingCommand): Promise<void> {
    await uow.orders.updateTracking(request.orderId, request.trackingNumber, request.trackingCarrier, request.trackingUrl);
  }
}

// Register Handlers
mediator.register('CreateOrderCommand', new CreateOrderHandler());
mediator.register('UpdateOrderStatusCommand', new UpdateOrderStatusHandler());
mediator.register('UpdateOrderTrackingCommand', new UpdateOrderTrackingHandler());

// Query Definitions
export class GetProductsQuery implements IRequest<any[]> {
  __brand?: 'IRequest';
  constructor(
    public readonly categoryId?: string,
    public readonly minPrice?: number,
    public readonly maxPrice?: number,
    public readonly minStock?: number
  ) {}
}

export class GetProductsHandler implements IRequestHandler<GetProductsQuery, any[]> {
  async handle(request: GetProductsQuery): Promise<any[]> {
    return uow.products.list({
      categoryId: request.categoryId,
      minPrice: request.minPrice,
      maxPrice: request.maxPrice,
      minStock: request.minStock
    });
  }
}

export class AddProductHandler implements IRequestHandler<AddProductCommand, string> {
  async handle(request: AddProductCommand): Promise<string> {
    const id = uuidv4();
    const product = {
      id,
      sku: request.sku,
      name: request.name,
      description: request.description,
      price: request.price,
      stockLevel: request.stockLevel,
      categoryId: request.categoryId,
      images: request.images,
      attributes: request.attributes,
      variations: request.variations?.map(v => ({ ...v, id: v.id || uuidv4(), productId: id })),
      createdAt: new Date()
    };
    await uow.products.create(product);

    const io = (global as any).io;
    if (io) {
      io.emit('product:stock_update', {
        productId: id,
        stockLevel: product.stockLevel
      });
      if (product.stockLevel < 5) {
        io.emit('admin:low_stock_notification', {
          productId: id,
          name: product.name,
          stockLevel: product.stockLevel
        });
      }
    }

    return id;
  }
}

export class UpdateProductHandler implements IRequestHandler<UpdateProductCommand, void> {
  async handle(request: UpdateProductCommand): Promise<void> {
    await uow.products.update({
      id: request.id,
      sku: request.sku,
      name: request.name,
      description: request.description,
      price: request.price,
      stockLevel: request.stockLevel,
      categoryId: request.categoryId,
      images: request.images,
      attributes: request.attributes,
      variations: request.variations?.map(v => ({ ...v, id: v.id || uuidv4(), productId: request.id })),
      updatedAt: new Date()
    } as any);

    const io = (global as any).io;
    if (io) {
      io.emit('product:stock_update', {
        productId: request.id,
        stockLevel: request.stockLevel
      });
      if (request.stockLevel < 5) {
        io.emit('admin:low_stock_notification', {
          productId: request.id,
          name: request.name,
          stockLevel: request.stockLevel
        });
      }
    }
  }
}

export class DeleteProductHandler implements IRequestHandler<DeleteProductCommand, void> {
  async handle(request: DeleteProductCommand): Promise<void> {
    await uow.products.delete(request.id);
  }
}

export class BulkUpdateCategoryHandler implements IRequestHandler<BulkUpdateCategoryCommand, void> {
  async handle(request: BulkUpdateCategoryCommand): Promise<void> {
    await uow.products.bulkUpdateCategory(request.productIds, request.categoryId);
  }
}

export class BulkApplyDiscountHandler implements IRequestHandler<BulkApplyDiscountCommand, void> {
  async handle(request: BulkApplyDiscountCommand): Promise<void> {
    await uow.products.bulkApplyDiscount(request.productIds, request.discountType, request.discountValue);
  }
}

export class ListAllOrdersHandler implements IRequestHandler<ListAllOrdersQuery, Order[]> {
  async handle(): Promise<Order[]> {
    return uow.orders.listAll();
  }
}

export class ListAllCouponsHandler implements IRequestHandler<ListAllCouponsQuery, any[]> {
  async handle(): Promise<any[]> {
    return uow.coupons.listAll();
  }
}

export class CreateCouponHandler implements IRequestHandler<CreateCouponCommand, void> {
  async handle(request: CreateCouponCommand): Promise<void> {
    await uow.coupons.create({
      id: uuidv4(),
      code: request.code,
      discountType: request.discountType,
      discountValue: request.discountValue,
      minOrderAmount: request.minOrderAmount,
      isActive: request.isActive,
      expiryDate: request.expiryDate,
      createdAt: new Date()
    });
  }
}

export class UpdateCouponHandler implements IRequestHandler<UpdateCouponCommand, void> {
  async handle(request: UpdateCouponCommand): Promise<void> {
    await uow.coupons.update({
      id: request.id,
      code: request.code,
      discountType: request.discountType,
      discountValue: request.discountValue,
      minOrderAmount: request.minOrderAmount,
      isActive: request.isActive,
      expiryDate: request.expiryDate,
      createdAt: new Date() // Keeping createdAt or retrieving it might be better, but for simplicity:
    });
  }
}

export class DeleteCouponHandler implements IRequestHandler<DeleteCouponCommand, void> {
  async handle(request: DeleteCouponCommand): Promise<void> {
    await uow.coupons.delete(request.id);
  }
}

export class ListAllReviewsHandler implements IRequestHandler<ListAllReviewsQuery, any[]> {
  async handle(): Promise<any[]> {
    return uow.reviews.listAll();
  }
}

export class UpdateReviewStatusHandler implements IRequestHandler<UpdateReviewStatusCommand, void> {
  async handle(request: UpdateReviewStatusCommand): Promise<void> {
    await uow.reviews.updateStatus(request.reviewId, request.status);
  }
}

export class DeleteReviewHandler implements IRequestHandler<DeleteReviewCommand, void> {
  async handle(request: DeleteReviewCommand): Promise<void> {
    await uow.reviews.delete(request.id);
  }
}

export class CreateReturnRequestHandler implements IRequestHandler<CreateReturnRequestCommand, string> {
  async handle(request: CreateReturnRequestCommand): Promise<string> {
    const order = await uow.orders.getById(request.orderId);
    if (!order) throw new Error('Order not found');
    if (order.status !== 'Delivered') throw new Error('Cannot return an item that has not been delivered');

    const deliveryDate = order.updatedAt; // Assuming updatedAt is set when status becomes Delivered
    const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
    if (Date.now() - deliveryDate.getTime() > thirtyDaysInMs) {
      throw new Error('Return window expired (30 days from delivery)');
    }

    const requestId = uuidv4();
    await uow.returns.create({
      id: requestId,
      userId: request.userId,
      orderId: request.orderId,
      productId: request.productId,
      reasonCode: request.reasonCode,
      returnMethod: request.returnMethod,
      status: 'Initiated',
      createdAt: new Date()
    });
    return requestId;
  }
}

export class ToggleDefaultAddressHandler implements IRequestHandler<ToggleDefaultAddressCommand, void> {
  async handle(request: ToggleDefaultAddressCommand): Promise<void> {
    await uow.addresses.setDefault(request.userId, request.addressId, request.type);
  }
}

export class UpdateProfileHandler implements IRequestHandler<UpdateProfileCommand, void> {
  async handle(request: UpdateProfileCommand): Promise<void> {
    const user = await uow.users.getById(request.userId);
    if (!user) throw new Error('User not found');
    
    const updatedUser = { ...user, ...request.data };
    await uow.users.update(updatedUser as any);
  }
}

export class AddAddressHandler implements IRequestHandler<AddAddressCommand, string> {
  async handle(request: AddAddressCommand): Promise<string> {
    const id = uuidv4();
    await uow.addresses.create({
      ...request.address,
      id,
      userId: request.userId,
      createdAt: new Date()
    });
    if (request.address.isDefault) {
      await uow.addresses.setDefault(request.userId, id, request.address.type);
    }
    return id;
  }
}

export class AddCardHandler implements IRequestHandler<AddCardCommand, string> {
  async handle(request: AddCardCommand): Promise<string> {
    const id = uuidv4();
    await uow.payments.create({
      ...request.card,
      id,
      userId: request.userId,
      createdAt: new Date()
    });
    if (request.card.isDefault) {
      await uow.payments.setDefault(request.userId, id);
    }
    return id;
  }
}

export class CreateWishlistHandler implements IRequestHandler<CreateWishlistCommand, string> {
  async handle(request: CreateWishlistCommand): Promise<string> {
    const id = uuidv4();
    await uow.wishlist.create({
      id,
      userId: request.userId,
      name: request.name,
      isPublic: request.isPublic,
      items: [],
      createdAt: new Date()
    });
    return id;
  }
}

export class AddToWishlistHandler implements IRequestHandler<AddToWishlistCommand, void> {
  async handle(request: AddToWishlistCommand): Promise<void> {
    await uow.wishlist.addItem(request.wishlistId, {
      productId: request.productId,
      priority: request.priority,
      addedAt: new Date()
    });
  }
}

export class SubmitReviewHandler implements IRequestHandler<SubmitReviewCommand, void> {
  async handle(request: SubmitReviewCommand): Promise<void> {
    const userOrders = await uow.orders.getByUserId(request.userId);
    const hasOrdered = userOrders.some(o => 
      o.status === 'Delivered' && 
      o.items?.some(i => i.productId === request.productId)
    );

    const user = await uow.users.getById(request.userId);

    await uow.reviews.create({
      id: uuidv4(),
      userId: request.userId,
      userName: user?.name || 'Anonymous',
      productId: request.productId,
      rating: request.rating,
      comment: request.comment,
      status: 'pending',
      isVerifiedPurchase: hasOrdered,
      helpfulVotes: 0,
      createdAt: new Date()
    });
  }
}

export class VoteReviewHelpfulHandler implements IRequestHandler<VoteReviewHelpfulCommand, void> {
  async handle(request: VoteReviewHelpfulCommand): Promise<void> {
    await uow.reviews.incrementHelpfulVotes(request.reviewId);
  }
}

export class UpdateAIPreferencesHandler implements IRequestHandler<UpdateAIPreferencesCommand, void> {
  async handle(request: UpdateAIPreferencesCommand): Promise<void> {
    await uow.users.updatePreferences(request.userId, request.preferences);
  }
}

mediator.register('CreateReturnRequestCommand', new CreateReturnRequestHandler());
mediator.register('ToggleDefaultAddressCommand', new ToggleDefaultAddressHandler());
mediator.register('UpdateProfileCommand', new UpdateProfileHandler());
mediator.register('AddAddressCommand', new AddAddressHandler());
mediator.register('AddCardCommand', new AddCardHandler());
mediator.register('CreateWishlistCommand', new CreateWishlistHandler());
mediator.register('AddToWishlistCommand', new AddToWishlistHandler());
mediator.register('SubmitReviewCommand', new SubmitReviewHandler());
mediator.register('VoteReviewHelpfulCommand', new VoteReviewHelpfulHandler());
mediator.register('UpdateAIPreferencesCommand', new UpdateAIPreferencesHandler());

mediator.register('AddProductCommand', new AddProductHandler());
mediator.register('UpdateProductCommand', new UpdateProductHandler());
mediator.register('DeleteProductCommand', new DeleteProductHandler());
mediator.register('BulkUpdateCategoryCommand', new BulkUpdateCategoryHandler());
mediator.register('BulkApplyDiscountCommand', new BulkApplyDiscountHandler());
mediator.register('ListAllOrdersQuery', new ListAllOrdersHandler());
mediator.register('GetProductsQuery', new GetProductsHandler());
mediator.register('ListAllCouponsQuery', new ListAllCouponsHandler());
mediator.register('CreateCouponCommand', new CreateCouponHandler());
mediator.register('UpdateCouponCommand', new UpdateCouponHandler());
mediator.register('DeleteCouponCommand', new DeleteCouponHandler());
mediator.register('ListAllReviewsQuery', new ListAllReviewsHandler());
mediator.register('UpdateReviewStatusCommand', new UpdateReviewStatusHandler());
mediator.register('DeleteReviewCommand', new DeleteReviewHandler());
