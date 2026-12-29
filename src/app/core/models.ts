export interface Product {
  id: number;
  title: string;
  category: string;
  subcategory?: string;
  price: number;
  img_path: string;
  stock?: number;
  rating?: number;
}

export interface OrderItem {
  OrderItemID: number;
  ProductID: number;
  ProductName: string;
  Quantity: number;
  UnitPrice: number;
  Subtotal: number;
}

export interface Payment {
  PaymentID: number;
  PaymentMethod: string;
  PaymentStatus: string;
  PaymentDate: string | null;
  PaymentAmount: number;
  TransactionCode: string | null;
}

export interface Fulfillment {
  PackedAt: string | null;
  SentDate: string | null;
  ReceivedDate: string | null;
  DeliveryStatus: string;
}

export interface ReturnRequest {
  RequestID: number;
  RequestType: string;
  Reason: string;
  RequestStatus: string;
  RequestedAt: string;
  RefundAmount: number;
}

export interface Order {
  OrderID: number;
  PublicOrderCode?: string | null;
  CustomerID: number | null;
  OrderDate: string;
  OrderStatus: string;
  TrackingCode: string | null;
  ShippingCarrier: string | null;
  ShippingAddress: string;
  ReceiverName: string;
  ReceiverPhone: string;
  ReceiverEmail?: string | null;
  ShippingFee: number;
  Notes?: string;
  CouponCode?: string;
  DiscountAmount?: number;
  CancelReason?: string;
  OrderItems: OrderItem[];
  Payment: Payment;
  Fulfillment: Fulfillment;
  ReturnRequest: ReturnRequest | null;
}

export interface Ingredient {
  text: string;
  productId: number | null;
}

export interface BlogFaq {
  name: string;
  time: string;
  question: string;
  answer: string;
}

export interface BlogPost {
  BlogID: number;
  AdminID: number;
  Title: string;
  Category: string;
  Content: string;
  ImageURL: string;
  CreatedAt: string;
  PostStatus: string;
  author?: string;
  date?: string;
  ingredients?: Ingredient[];
  steps?: string[];
  faqs?: BlogFaq[];
}

export interface CommunityPost {
  PostID: number;
  CustomerID: number | null;
  CustomerName?: string | null;
  AdminID: number | null;
  ParentPostID: number | null;
  BlogID?: number | null;
  BlogTitle?: string;
  Content: string;
  CreatedAt: string;
  PostStatus: string;
}
