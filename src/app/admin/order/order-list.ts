import { Component, computed, signal } from '@angular/core';
import { Order } from '../../core/models';
import { distinct, downloadCsv } from '../admin-api';
import { LIST_UI, Stat } from '../shared/ui';
import { OrderPage } from './order-page';

@Component({
  selector: 'admin-order-list',
  imports: [...LIST_UI],
  template: `
    <admin-section heading="Order Management" crumb="Order List" [stats]="stats()" [tabs]="tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" aria-label="Search order" placeholder="Search order..." />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <select class="product-select" [(ngModel)]="orderStatus" aria-label="Filter by order status">
          <option value="all">All order statuses</option>
          @for (item of orderStatuses(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <select class="product-select" [(ngModel)]="paymentStatus" aria-label="Filter by payment status">
          <option value="all">All payment statuses</option>
          @for (item of paymentStatuses(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <button type="button" class="secondary-btn product-action-btn" (click)="exportCsv()"><i class="fa-solid fa-download"></i> Export</button>
        <button type="button" class="primary-btn product-action-btn" (click)="add()"><i class="fa-solid fa-plus"></i> Add Order</button>
      </div>
      <div class="product-table-wrap">
        <table class="product-table">
          <thead>
            <tr>
              <th adminSort="OrderID" [list]="this">Order</th>
              <th adminSort="ReceiverName" [list]="this">Customer</th>
              <th adminSort="OrderDate" [list]="this">Date</th>
              <th adminSort="total" [list]="this">Total</th>
              <th adminSort="payment" [list]="this">Payment</th>
              <th adminSort="delivery" [list]="this">Delivery</th>
              <th adminSort="OrderStatus" [list]="this">Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (row of pageRows(); track row.OrderID) {
              <tr>
                <td>
                  <div class="product-cell">
                    <admin-thumb [label]="row.ShippingCarrier || 'O'" />
                    <div><h4>#{{ row.OrderID }}</h4><p>{{ row.TrackingCode || 'No tracking code' }}</p></div>
                  </div>
                </td>
                <td><strong>{{ receiver(row) }}</strong><p>{{ row.ReceiverPhone }}</p></td>
                <td>{{ shortDate(row.OrderDate) }}</td>
                <td>{{ vnd(totalOf(row)) }}</td>
                <td><span class="product-status {{ statusClass(row.Payment.PaymentStatus) }}">{{ row.Payment.PaymentStatus }}</span></td>
                <td>{{ row.Fulfillment.DeliveryStatus }}</td>
                <td><span class="product-status {{ statusClass(row.OrderStatus) }}">{{ row.OrderStatus }}</span></td>
                <td>
                  <div class="row-actions">
                    <button type="button" aria-label="Edit order" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i></button>
                    <button type="button" aria-label="View order info" (click)="open('view', row)"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="8" noun="orders"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="orders" />

      @if (modal(); as m) {
        @let row = m.row;
        <admin-modal outside [heading]="m.mode === 'add' ? 'Add Order' : m.mode === 'edit' ? 'Edit Order Info' : 'Order Info'" (closed)="close()">
          @if (m.mode === 'view') {
            <div class="product-detail-grid">
              <span>Order ID</span><strong>#{{ row.OrderID }}</strong>
              @if (row.PublicOrderCode) { <span>Order code</span><strong>{{ row.PublicOrderCode }}</strong> }
              <span>Customer ID</span><strong>{{ row.CustomerID ? '#' + row.CustomerID : 'Guest' }}</strong>
              <span>Receiver</span><strong>{{ receiver(row) }} - {{ row.ReceiverPhone }}</strong>
              <span>Address</span><strong>{{ row.ShippingAddress }}</strong>
              <span>Order Date</span><strong>{{ shortDate(row.OrderDate) }}</strong>
              <span>Status</span><strong>{{ row.OrderStatus }}</strong>
              @if (row.CancelReason) { <span>Cancel reason</span><strong>{{ row.CancelReason }}</strong> }
              <span>Payment</span><strong>{{ row.Payment.PaymentMethod }} / {{ row.Payment.PaymentStatus }}</strong>
              <span>Delivery</span><strong>{{ row.ShippingCarrier || 'N/A' }} / {{ row.Fulfillment.DeliveryStatus }}</strong>
              <span>Tracking</span><strong>{{ row.TrackingCode || 'N/A' }}</strong>
              @if (row.DiscountAmount) { <span>Discount</span><strong>-{{ vnd(row.DiscountAmount) }} {{ row.CouponCode }}</strong> }
              <span>Total</span><strong>{{ vnd(totalOf(row)) }}</strong>
            </div>
            <div class="category-detail-list">
              @for (item of row.OrderItems; track item.OrderItemID) {
                <div><strong>{{ item.ProductName }}</strong><p>Quantity: {{ item.Quantity }} - Unit price: {{ vnd(item.UnitPrice) }} - Subtotal: {{ vnd(item.Subtotal) }}</p></div>
              } @empty {
                <div><strong>No order items</strong><p>This manually added order has no product lines yet.</p></div>
              }
            </div>
            @if (row.ReturnRequest; as request) {
              <div class="category-detail-list">
                <div><strong>Return request #{{ request.RequestID }}</strong><p>{{ request.RequestStatus }} - {{ shortDate(request.RequestedAt) }}</p><p>{{ request.Reason }}</p></div>
              </div>
            }
            <div class="product-form-actions">
              <button type="button" class="secondary-btn" (click)="close()">Close</button>
              <button type="button" class="primary-btn" (click)="open('edit', row)">Edit Order</button>
            </div>
          } @else {
            <form class="product-form" #form="ngForm" (ngSubmit)="form.valid && persist(row)">
              <div class="two-columns">
                <div class="form-row"><label for="name">Receiver name</label><input id="name" name="name" [(ngModel)]="row.ReceiverName" required /></div>
                <div class="form-row"><label for="phone">Receiver phone</label><input id="phone" name="phone" type="tel" [(ngModel)]="row.ReceiverPhone" required /></div>
              </div>
              <div class="two-columns">
                <div class="form-row"><label for="status">Order status</label><select id="status" name="status" [(ngModel)]="row.OrderStatus"><option>Processing</option><option>Completed</option><option>Cancelled</option></select></div>
                <div class="form-row"><label for="payment">Payment status</label><select id="payment" name="payment" [(ngModel)]="row.Payment.PaymentStatus"><option>Paid</option><option>Pending</option><option>Failed</option></select></div>
              </div>
              <div class="two-columns">
                <div class="form-row"><label for="carrier">Carrier</label><input id="carrier" name="carrier" [(ngModel)]="row.ShippingCarrier" placeholder="GHN, GHTK..." /></div>
                <div class="form-row"><label for="tracking">Tracking code</label><input id="tracking" name="tracking" [(ngModel)]="row.TrackingCode" /></div>
              </div>
              <div class="two-columns">
                <div class="form-row"><label for="delivery">Delivery status</label><select id="delivery" name="delivery" [(ngModel)]="row.Fulfillment.DeliveryStatus"><option>Pending</option><option>Packed</option><option>Shipping</option><option>Delivered</option><option>Cancelled</option></select></div>
                <div class="form-row"><label for="fee">Shipping fee</label><input id="fee" name="fee" type="number" min="0" step="1000" [(ngModel)]="row.ShippingFee" /></div>
              </div>
              <div class="form-row"><label for="address">Shipping address</label><textarea id="address" name="address" rows="3" [(ngModel)]="row.ShippingAddress"></textarea></div>
              <div class="product-form-actions">
                <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
                <button type="submit" class="primary-btn">{{ m.mode === 'add' ? 'Add Order' : 'Save Changes' }}</button>
              </div>
            </form>
          }
        </admin-modal>
      }
    </admin-section>
  `,
})
export class OrderListPage extends OrderPage {
  protected readonly orderStatus = signal('all');
  protected readonly paymentStatus = signal('all');
  protected readonly orderStatuses = computed(() => distinct(this.rows(), (row) => row.OrderStatus));
  protected readonly paymentStatuses = computed(() => distinct(this.rows(), (row) => row.Payment.PaymentStatus));

  protected readonly stats = computed<Stat[]>(() => {
    const count = (status: string) => this.rows().filter((row) => row.OrderStatus === status).length;
    return [
      { label: 'Total Orders', value: this.rows().length, note: 'All customer orders', icon: 'fa-solid fa-cart-shopping' },
      { label: 'Completed', value: count('Completed'), note: 'Orders delivered or paid', icon: 'fa-solid fa-circle-check', color: 'gold' },
      { label: 'Processing', value: count('Processing'), note: 'Orders being handled', icon: 'fa-solid fa-spinner', color: 'brown' },
      { label: 'Return Requests', value: this.rows().filter((row) => row.ReturnRequest).length, note: 'Orders with return requests', icon: 'fa-solid fa-arrow-rotate-left' },
    ];
  });

  protected matches(row: Order, query: string): boolean {
    return (
      (this.orderStatus() === 'all' || row.OrderStatus === this.orderStatus()) &&
      (this.paymentStatus() === 'all' || row.Payment.PaymentStatus === this.paymentStatus()) &&
      this.contains(query, row.OrderID, row.PublicOrderCode, row.CustomerID, row.ReceiverName, row.ReceiverPhone, row.TrackingCode, row.ShippingCarrier)
    );
  }

  protected override sortValue(row: Order, key: string): string | number {
    if (key === 'total') return this.totalOf(row);
    if (key === 'payment') return row.Payment.PaymentStatus;
    if (key === 'delivery') return row.Fulfillment.DeliveryStatus;
    return super.sortValue(row, key);
  }

  protected add(): void {
    this.open('add', {
      OrderID: this.nextId(8000),
      CustomerID: null,
      OrderDate: new Date().toISOString(),
      OrderStatus: 'Processing',
      TrackingCode: '',
      ShippingCarrier: '',
      ShippingAddress: '',
      ReceiverName: '',
      ReceiverPhone: '',
      ShippingFee: 0,
      OrderItems: [],
      Payment: { PaymentID: 0, PaymentMethod: 'COD', PaymentStatus: 'Pending', PaymentDate: null, PaymentAmount: 0, TransactionCode: null },
      Fulfillment: { PackedAt: null, SentDate: null, ReceivedDate: null, DeliveryStatus: 'Pending' },
      ReturnRequest: null,
    });
  }

  protected exportCsv(): void {
    downloadCsv(
      'bakeit-orders.csv',
      ['Order ID', 'Customer ID', 'Receiver Name', 'Receiver Phone', 'Order Date', 'Order Status', 'Payment Method', 'Payment Status', 'Delivery Status', 'Carrier', 'Tracking Code', 'Shipping Fee', 'Total', 'Shipping Address'],
      this.filtered().map((o) => [o.OrderID, o.CustomerID, this.receiver(o), o.ReceiverPhone, o.OrderDate, o.OrderStatus, o.Payment.PaymentMethod, o.Payment.PaymentStatus, o.Fulfillment.DeliveryStatus, o.ShippingCarrier, o.TrackingCode, o.ShippingFee, this.totalOf(o), o.ShippingAddress]),
    );
  }
}
