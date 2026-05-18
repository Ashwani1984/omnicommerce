import { IRequest } from "./dispatcher";
import { Address, OrderItem, PaymentProfile, ProductVariation } from "../domain/entities";

export class AddToCartCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly productId: string,
    public readonly quantity: number,
    public readonly sessionId: string
  ) {}
}

export class CreateOrderCommand implements IRequest<string> {
  __brand?: 'IRequest';
  constructor(
    public readonly userId: string,
    public readonly items: { productId: string; quantity: number }[],
    public readonly shippingAddress: string
  ) {}
}

export class UpdateOrderStatusCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly orderId: string,
    public readonly status: string
  ) {}
}

export class UpdateOrderTrackingCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly orderId: string,
    public readonly trackingNumber: string,
    public readonly trackingCarrier: string,
    public readonly trackingUrl?: string
  ) {}
}

export class AddProductCommand implements IRequest<string> {
  __brand?: 'IRequest';
  constructor(
    public readonly sku: string,
    public readonly name: string,
    public readonly description: string,
    public readonly price: number,
    public readonly stockLevel: number,
    public readonly categoryId: string,
    public readonly images: string[],
    public readonly attributes: Record<string, any>,
    public readonly variations?: ProductVariation[]
  ) {}
}

export class UpdateProductCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly id: string,
    public readonly sku: string,
    public readonly name: string,
    public readonly description: string,
    public readonly price: number,
    public readonly stockLevel: number,
    public readonly categoryId: string,
    public readonly images: string[],
    public readonly attributes: Record<string, any>,
    public readonly variations?: ProductVariation[]
  ) {}
}

export class DeleteProductCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(public readonly id: string) {}
}

export class BulkUpdateCategoryCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly productIds: string[],
    public readonly categoryId: string
  ) {}
}

export class BulkApplyDiscountCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly productIds: string[],
    public readonly discountType: 'percentage' | 'fixed',
    public readonly discountValue: number
  ) {}
}

export class ListAllOrdersQuery implements IRequest<OrderItem[]> {
  __brand?: 'IRequest';
}

export class ListAllCouponsQuery implements IRequest<void> {
  __brand?: 'IRequest';
}

export class CreateCouponCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly code: string,
    public readonly discountType: 'percentage' | 'fixed',
    public readonly discountValue: number,
    public readonly minOrderAmount: number,
    public readonly isActive: boolean,
    public readonly expiryDate?: Date
  ) {}
}

export class UpdateCouponCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly id: string,
    public readonly code: string,
    public readonly discountType: 'percentage' | 'fixed',
    public readonly discountValue: number,
    public readonly minOrderAmount: number,
    public readonly isActive: boolean,
    public readonly expiryDate?: Date
  ) {}
}

export class DeleteCouponCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(public readonly id: string) {}
}

export class ListAllReviewsQuery implements IRequest<any[]> {
  __brand?: 'IRequest';
}

export class UpdateReviewStatusCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly reviewId: string,
    public readonly status: 'pending' | 'approved' | 'rejected'
  ) {}
}

export class DeleteReviewCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(public readonly id: string) {}
}

export class CreateReturnRequestCommand implements IRequest<string> {
  __brand?: 'IRequest';
  constructor(
    public readonly userId: string,
    public readonly orderId: string,
    public readonly productId: string,
    public readonly reasonCode: string,
    public readonly returnMethod: string
  ) {}
}

export class ToggleDefaultAddressCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly userId: string,
    public readonly addressId: string,
    public readonly type: 'Shipping' | 'Billing'
  ) {}
}

export class UpdateProfileCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly userId: string,
    public readonly data: {
      name?: string;
      phone?: string;
      language?: string;
      currency?: string;
    }
  ) {}
}

export class AddAddressCommand implements IRequest<string> {
  __brand?: 'IRequest';
  constructor(public readonly userId: string, public readonly address: Omit<Address, 'id' | 'userId' | 'createdAt'>) {}
}

export class AddCardCommand implements IRequest<string> {
  __brand?: 'IRequest';
  constructor(public readonly userId: string, public readonly card: Omit<PaymentProfile, 'id' | 'userId' | 'createdAt'>) {}
}

export class CreateWishlistCommand implements IRequest<string> {
  __brand?: 'IRequest';
  constructor(public readonly userId: string, public readonly name: string, public readonly isPublic: boolean) {}
}

export class AddToWishlistCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(public readonly wishlistId: string, public readonly productId: string, public readonly priority: 'Low' | 'Medium' | 'High') {}
}

export class SubmitReviewCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(
    public readonly userId: string,
    public readonly productId: string,
    public readonly rating: number,
    public readonly comment: string
  ) {}
}

export class VoteReviewHelpfulCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(public readonly reviewId: string) {}
}

export class UpdateAIPreferencesCommand implements IRequest<void> {
  __brand?: 'IRequest';
  constructor(public readonly userId: string, public readonly preferences: any) {}
}
