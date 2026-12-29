import { Component, computed, signal } from '@angular/core';
import { Order } from '../../core/models';
import { distinct } from '../admin-api';
import { LIST_UI, Stat } from '../shared/ui';
import { OrderPage } from './order-page';

@Component({
  selector: 'admin-payments',
  imports: [...LIST_UI],
  template: `
    <admin-section heading="Order Management" crumb="Payment Review" [stats]="stats()" [tabs]="tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" aria-label="Search payment" placeholder="Search payment..." />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <select class="product-select" [(ngModel)]="status" aria-label="Filter by payment status">
          <option value="all">All payment statuses</option>
          @for (item of statuses(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <select class="product-select" [(ngModel)]="method" aria-label="Filter by payment method">
          <option value="all">All methods</option>
          @for (item of methods(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
      </div>
      <div class="product-table-wrap">
        <table class="product-table">
          <thead><tr><th>Payment</th><th>Order</th><th>Method</th><th>Amount</th><th>Payment Date</th><th>Transaction</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            @for (row of pageRows(); track row.OrderID) {
              <tr>
                <td><strong>#{{ row.Payment.PaymentID || 'N/A' }}</strong></td>
                <td><strong>#{{ row.OrderID }}</strong><p>{{ receiver(row) || 'No receiver' }}</p></td>
                <td>{{ row.Payment.PaymentMethod }}</td>
                <td>{{ vnd(row.Payment.PaymentAmount) }}</td>
                <td>{{ shortDate(row.Payment.PaymentDate) }}</td>
                <td>{{ row.Payment.TransactionCode || 'N/A' }}</td>
                <td><span class="product-status {{ statusClass(row.Payment.PaymentStatus) }}">{{ row.Payment.PaymentStatus }}</span></td>
                <td>
                  <div class="row-actions">
                    <button type="button" aria-label="Mark paid" (click)="update(row, 'Paid')"><i class="fa-solid fa-check"></i></button>
                    <button type="button" aria-label="Mark failed" (click)="update(row, 'Failed')"><i class="fa-solid fa-xmark"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="8" noun="payments"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="payments" />
    </admin-section>
  `,
})
export class PaymentsPage extends OrderPage {
  protected readonly status = signal('all');
  protected readonly method = signal('all');
  protected readonly statuses = computed(() => distinct(this.rows(), (row) => row.Payment.PaymentStatus));
  protected readonly methods = computed(() => distinct(this.rows(), (row) => row.Payment.PaymentMethod));

  protected readonly stats = computed<Stat[]>(() => {
    const byStatus = (status: string) => this.rows().filter((row) => row.Payment.PaymentStatus === status);
    return [
      { label: 'Total Payments', value: this.rows().length, note: 'Payments attached to orders', icon: 'fa-solid fa-credit-card' },
      { label: 'Pending', value: byStatus('Pending').length, note: 'Need review or collection', icon: 'fa-solid fa-clock', color: 'gold' },
      { label: 'Failed', value: byStatus('Failed').length, note: 'Payment exceptions', icon: 'fa-solid fa-triangle-exclamation', color: 'brown' },
      { label: 'Paid Value', value: this.vnd(byStatus('Paid').reduce((sum, row) => sum + row.Payment.PaymentAmount, 0)), note: 'Confirmed payment amount', icon: 'fa-solid fa-sack-dollar' },
    ];
  });

  protected matches(row: Order, query: string): boolean {
    const payment = row.Payment;
    return (
      (this.status() === 'all' || payment.PaymentStatus === this.status()) &&
      (this.method() === 'all' || payment.PaymentMethod === this.method()) &&
      this.contains(query, payment.PaymentID, row.OrderID, row.ReceiverName, payment.PaymentMethod, payment.PaymentStatus, payment.TransactionCode)
    );
  }

  protected update(row: Order, status: string): void {
    const date = status === 'Paid' ? (row.Payment.PaymentDate ?? new Date().toISOString()) : row.Payment.PaymentDate;
    void this.persist({ ...row, Payment: { ...row.Payment, PaymentStatus: status, PaymentDate: date } });
  }
}
