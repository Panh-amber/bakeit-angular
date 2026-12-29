import { Component, computed, signal } from '@angular/core';
import { shortDate } from '../../core/format';
import { distinct, downloadCsv } from '../admin-api';
import { ListPage } from '../shared/list-page';
import { CUSTOMER_TABS, LIST_UI, Stat } from '../shared/ui';

export interface Customer {
  CustomerID: number;
  FullName: string;
  Email: string;
  Phone: string;
  CreatedAt: string;
  LoyaltyPoint: number;
  CustomerStatus: string;
  SupportRequests: { RequestID: number; OrderID: number | null; RequestType: string; RequestContent: string; RequestStatus: string; CreatedAt: string; ResolvedAt: string | null }[];
}

@Component({
  selector: 'admin-customers',
  imports: [...LIST_UI],
  template: `
    <admin-section heading="Customer Management" crumb="Customer List" [stats]="stats()" [tabs]="tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" aria-label="Search customer" placeholder="Search customer..." />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <select class="product-select" [(ngModel)]="status" aria-label="Filter by status">
          <option value="all">All statuses</option>
          @for (item of statuses(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <button type="button" class="secondary-btn product-action-btn" (click)="exportCsv()"><i class="fa-solid fa-download"></i> Export</button>
        <button type="button" class="primary-btn product-action-btn" (click)="add()"><i class="fa-solid fa-plus"></i> Add Customer</button>
      </div>
      <div class="product-table-wrap">
        <table class="product-table">
          <thead>
            <tr>
              <th adminSort="FullName" [list]="this">Customer</th>
              <th>Phone</th>
              <th adminSort="CreatedAt" [list]="this">Joined</th>
              <th adminSort="CustomerStatus" [list]="this">Status</th>
              <th adminSort="requests" [list]="this">Requests</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (row of pageRows(); track row.CustomerID) {
              <tr>
                <td>
                  <div class="product-cell">
                    <div class="product-thumb"><span style="display: grid">{{ initials(row) }}</span></div>
                    <div><h4>{{ row.FullName }}</h4><p>{{ row.Email }}</p></div>
                  </div>
                </td>
                <td>{{ row.Phone }}</td>
                <td>{{ shortDate(row.CreatedAt) }}</td>
                <td><span class="product-status" [class.out]="row.CustomerStatus === 'Blocked'" [class.in]="row.CustomerStatus !== 'Blocked'">{{ row.CustomerStatus }}</span></td>
                <td><span class="product-status" [class.low]="openCount(row)" [class.in]="!openCount(row)">{{ openCount(row) }} open</span></td>
                <td>
                  <div class="row-actions">
                    <button type="button" aria-label="Edit customer" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i></button>
                    <button type="button" aria-label="View customer info" (click)="open('view', row)"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="6" noun="customers"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="customers" />

      @if (modal(); as m) {
        @let row = m.row;
        <admin-modal outside [heading]="m.mode === 'add' ? 'Add Customer' : m.mode === 'edit' ? 'Edit Customer Info' : 'Customer Info'" (closed)="close()">
          @if (m.mode === 'view') {
            <div class="product-detail-grid">
              <span>Customer ID</span><strong>#{{ row.CustomerID }}</strong>
              <span>Name</span><strong>{{ row.FullName }}</strong>
              <span>Email</span><strong>{{ row.Email }}</strong>
              <span>Phone</span><strong>{{ row.Phone }}</strong>
              <span>Joined</span><strong>{{ shortDate(row.CreatedAt) }}</strong>
              <span>Loyalty points</span><strong>{{ row.LoyaltyPoint }}</strong>
              <span>Status</span><strong>{{ row.CustomerStatus }}</strong>
              <span>Requests</span><strong>{{ openCount(row) }} open / {{ row.SupportRequests.length }} total</strong>
            </div>
            <div class="category-detail-list">
              @for (request of row.SupportRequests.slice(0, 6); track request.RequestID) {
                <div>
                  <strong>#{{ request.RequestID }} - {{ request.RequestType }}</strong>
                  <p>Order #{{ request.OrderID }} · {{ request.RequestStatus }} · {{ shortDate(request.CreatedAt) }}</p>
                  <p>{{ request.RequestContent }}</p>
                </div>
              } @empty {
                <div><strong>No support requests</strong><p>This customer has no recorded support history.</p></div>
              }
            </div>
            <div class="product-form-actions">
              <button type="button" class="secondary-btn" (click)="close()">Close</button>
              <button type="button" class="primary-btn" (click)="open('edit', row)">Edit Customer</button>
            </div>
          } @else {
            <form class="product-form" #form="ngForm" (ngSubmit)="form.valid && persist(row)">
              <div class="form-row"><label for="name">Full name</label><input id="name" name="name" [(ngModel)]="row.FullName" required /></div>
              <div class="two-columns">
                <div class="form-row"><label for="email">Email</label><input id="email" name="email" type="email" email [(ngModel)]="row.Email" required /></div>
                <div class="form-row"><label for="phone">Phone</label><input id="phone" name="phone" type="tel" [(ngModel)]="row.Phone" required /></div>
              </div>
              <div class="two-columns">
                <div class="form-row"><label for="status">Status</label><select id="status" name="status" [(ngModel)]="row.CustomerStatus"><option>Active</option><option>Blocked</option></select></div>
                <div class="form-row"><label for="created">Created at</label><input id="created" name="created" type="datetime-local" [ngModel]="row.CreatedAt.slice(0, 16)" (ngModelChange)="row.CreatedAt = $event" required /></div>
              </div>
              <div class="product-form-actions">
                <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
                <button type="submit" class="primary-btn">{{ m.mode === 'add' ? 'Add Customer' : 'Save Changes' }}</button>
              </div>
            </form>
          }
        </admin-modal>
      }
    </admin-section>
  `,
})
export class CustomersPage extends ListPage<Customer> {
  protected readonly dataset = 'Customers';
  protected readonly tabs = CUSTOMER_TABS;
  protected readonly shortDate = shortDate;
  protected readonly status = signal('all');
  protected readonly statuses = computed(() => distinct(this.rows(), (row) => row.CustomerStatus));

  protected readonly stats = computed<Stat[]>(() => {
    const rows = this.rows();
    const blocked = rows.filter((row) => row.CustomerStatus === 'Blocked').length;
    return [
      { label: 'Total Customers', value: rows.length, note: 'All customer accounts', icon: 'fa-solid fa-users' },
      { label: 'Active', value: rows.length - blocked, note: 'Customers in good standing', icon: 'fa-solid fa-user-check', color: 'gold' },
      { label: 'Blocked', value: blocked, note: 'Restricted accounts', icon: 'fa-solid fa-user-lock', color: 'brown' },
      { label: 'Open Requests', value: rows.reduce((sum, row) => sum + this.openCount(row), 0), note: 'Support items not resolved', icon: 'fa-regular fa-circle-question' },
    ];
  });

  protected idOf(row: Customer): number {
    return row.CustomerID;
  }

  protected openCount(row: Customer): number {
    return row.SupportRequests.filter((request) => request.RequestStatus !== 'Resolved' && !request.ResolvedAt).length;
  }

  protected initials(row: Customer): string {
    const parts = row.FullName.trim().split(/\s+/);
    return (parts.length > 1 ? parts[0].charAt(0) + parts[parts.length - 1].charAt(0) : parts[0].charAt(0) || 'C').toUpperCase();
  }

  protected matches(row: Customer, query: string): boolean {
    return (this.status() === 'all' || row.CustomerStatus === this.status()) && this.contains(query, row.FullName, row.Email, row.Phone, row.CustomerID);
  }

  protected override sortValue(row: Customer, key: string): string | number {
    return key === 'requests' ? this.openCount(row) : super.sortValue(row, key);
  }

  protected add(): void {
    this.open('add', { CustomerID: this.nextId(1000), FullName: '', Email: '', Phone: '', CreatedAt: new Date().toISOString(), LoyaltyPoint: 0, CustomerStatus: 'Active', SupportRequests: [] });
  }

  protected exportCsv(): void {
    downloadCsv(
      'bakeit-customers.csv',
      ['Customer ID', 'Full Name', 'Email', 'Phone', 'Created At', 'Loyalty Point', 'Status', 'Open Requests', 'Total Requests'],
      this.filtered().map((row) => [row.CustomerID, row.FullName, row.Email, row.Phone, row.CreatedAt, row.LoyaltyPoint, row.CustomerStatus, this.openCount(row), row.SupportRequests.length]),
    );
  }
}
