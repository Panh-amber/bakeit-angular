import { Component, computed, signal } from '@angular/core';
import { Order } from '../../core/models';
import { distinct } from '../admin-api';
import { LIST_UI, Stat } from '../shared/ui';
import { OrderPage } from './order-page';

@Component({
  selector: 'admin-returns',
  imports: [...LIST_UI],
  template: `
    <admin-section heading="Order Management" crumb="Returns & Refunds" [stats]="stats()" [tabs]="tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" aria-label="Search request" placeholder="Search request..." />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <select class="product-select" [(ngModel)]="status" aria-label="Filter by request status">
          <option value="all">All request statuses</option>
          @for (item of statuses(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
      </div>
      <div class="product-table-wrap">
        <table class="product-table">
          <thead><tr><th>Request</th><th>Order</th><th>Customer</th><th>Type</th><th>Reason</th><th>Requested</th><th>Refund</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            @for (row of pageRows(); track row.OrderID) {
              @let request = row.ReturnRequest!;
              <tr>
                <td><strong>#{{ request.RequestID }}</strong></td>
                <td><strong>#{{ row.OrderID }}</strong><p>{{ receiver(row) }}</p></td>
                <td>#{{ row.CustomerID }}</td>
                <td>{{ request.RequestType }}</td>
                <td>{{ request.Reason }}</td>
                <td>{{ shortDate(request.RequestedAt) }}</td>
                <td>{{ vnd(request.RefundAmount) }}</td>
                <td><span class="product-status {{ statusClass(request.RequestStatus) }}">{{ request.RequestStatus }}</span></td>
                <td>
                  <div class="row-actions">
                    <button type="button" aria-label="Resolve request" (click)="update(row, 'Resolved')"><i class="fa-solid fa-check"></i></button>
                    <button type="button" aria-label="Reject request" (click)="update(row, 'Rejected')"><i class="fa-solid fa-xmark"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="9" noun="return requests"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="requests" />
    </admin-section>
  `,
})
export class ReturnsPage extends OrderPage {
  protected readonly status = signal('all');
  private readonly requests = computed(() => this.rows().flatMap((row) => (row.ReturnRequest ? [row.ReturnRequest] : [])));
  protected readonly statuses = computed(() => distinct(this.requests(), (request) => request.RequestStatus));

  protected readonly stats = computed<Stat[]>(() => {
    const count = (...statuses: string[]) => this.requests().filter((request) => statuses.includes(request.RequestStatus)).length;
    const refund = this.requests().reduce((sum, request) => sum + (request.RefundAmount || 0), 0);
    return [
      { label: 'Total Requests', value: this.requests().length, note: 'Requests stored with orders', icon: 'fa-solid fa-arrow-rotate-left' },
      { label: 'Open', value: count('Open', 'Pending'), note: 'Waiting for review', icon: 'fa-solid fa-clock', color: 'gold' },
      { label: 'Resolved', value: count('Resolved', 'Approved'), note: 'Approved or completed', icon: 'fa-solid fa-circle-check', color: 'brown' },
      { label: 'Refund Value', value: this.vnd(refund), note: 'Total requested refund', icon: 'fa-solid fa-money-bill-transfer' },
    ];
  });

  protected matches(row: Order, query: string): boolean {
    const request = row.ReturnRequest;
    return (
      request !== null &&
      (this.status() === 'all' || request.RequestStatus === this.status()) &&
      this.contains(query, request.RequestID, row.OrderID, row.CustomerID, request.RequestType, request.Reason, row.ReceiverName)
    );
  }

  protected update(row: Order, status: string): void {
    void this.persist({ ...row, ReturnRequest: { ...row.ReturnRequest!, RequestStatus: status } });
  }
}
