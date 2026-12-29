import { Component, computed, signal } from '@angular/core';
import { shortDate } from '../../core/format';
import { distinct, downloadCsv } from '../admin-api';
import { ListPage } from '../shared/list-page';
import { CUSTOMER_TABS, LIST_UI, Stat } from '../shared/ui';
import { Customer } from './customers';

interface SupportRequest {
  RequestID: number;
  CustomerID: number | null;
  CustomerName?: string;
  CustomerEmail?: string;
  CustomerPhone?: string;
  OrderID: number | null;
  RequestType: string;
  RequestContent: string;
  RequestStatus: string;
  CreatedAt: string;
  ResolvedAt: string | null;
}

@Component({
  selector: 'admin-support-requests',
  imports: [...LIST_UI],
  template: `
    <admin-section heading="Customer Management" crumb="Support Requests" [stats]="stats()" [tabs]="tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" aria-label="Search request" placeholder="Search request..." />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <select class="product-select" [(ngModel)]="status" aria-label="Filter by status">
          <option value="all">All statuses</option>
          @for (item of statuses(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <select class="product-select" [(ngModel)]="type" aria-label="Filter by type">
          <option value="all">All types</option>
          @for (item of types(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <button type="button" class="secondary-btn product-action-btn" (click)="reset()"><i class="fa-solid fa-rotate-left"></i> Reset</button>
        <button type="button" class="secondary-btn product-action-btn" (click)="exportCsv()"><i class="fa-solid fa-download"></i> Export</button>
        <button type="button" class="primary-btn product-action-btn" (click)="add()"><i class="fa-solid fa-plus"></i> Add Request</button>
      </div>
      <div class="product-table-wrap">
        <table class="product-table">
          <thead><tr><th adminSort="RequestID" [list]="this">Request</th><th>Customer</th><th>Order</th><th>Type</th><th adminSort="RequestStatus" [list]="this">Status</th><th adminSort="CreatedAt" [list]="this">Created</th><th>Action</th></tr></thead>
          <tbody>
            @for (row of pageRows(); track row.RequestID) {
              <tr>
                <td><strong>{{ code(row) }}</strong><p class="table-subtext">{{ row.RequestContent.slice(0, 90) }}</p></td>
                <td><strong>{{ nameOf(row) }}</strong><p class="table-subtext">{{ emailOf(row) }}</p></td>
                <td>{{ row.OrderID ? '#' + row.OrderID : '-' }}</td>
                <td><span class="category-sub">{{ row.RequestType }}</span></td>
                <td><span class="product-status {{ statusClass(row.RequestStatus) }}">{{ row.RequestStatus }}</span></td>
                <td>{{ shortDate(row.CreatedAt) }}</td>
                <td>
                  <div class="row-actions">
                    <button type="button" aria-label="View request" (click)="open('view', row)"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                    <button type="button" aria-label="Edit request" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i></button>
                    <button type="button" aria-label="Mark as resolved" [disabled]="row.RequestStatus === 'Resolved'" (click)="save({ ...row, RequestStatus: 'Resolved' })"><i class="fa-regular fa-circle-check"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="7" noun="requests"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="requests" />

      @if (modal(); as m) {
        @let row = m.row;
        <admin-modal outside [heading]="m.mode === 'add' ? 'Add Support Request' : m.mode === 'edit' ? 'Edit Support Request' : 'Support Request Info'" (closed)="close()">
          @if (m.mode === 'view') {
            <div class="product-detail-grid">
              <span>Request ID</span><strong>{{ code(row) }}</strong>
              <span>Customer</span><strong>{{ nameOf(row) }}</strong>
              <span>Email</span><strong>{{ emailOf(row) || '-' }}</strong>
              @if (row.CustomerPhone) { <span>Phone</span><strong>{{ row.CustomerPhone }}</strong> }
              <span>Order ID</span><strong>{{ row.OrderID ? '#' + row.OrderID : '-' }}</strong>
              <span>Type</span><strong>{{ row.RequestType }}</strong>
              <span>Status</span><strong>{{ row.RequestStatus }}</strong>
              <span>Created</span><strong>{{ shortDate(row.CreatedAt) }}</strong>
              <span>Resolved</span><strong>{{ row.ResolvedAt ? shortDate(row.ResolvedAt) : '-' }}</strong>
            </div>
            <div class="category-detail-list"><div><strong>Request content</strong><p>{{ row.RequestContent }}</p></div></div>
            <div class="product-form-actions">
              <button type="button" class="secondary-btn" (click)="close()">Close</button>
              <button type="button" class="primary-btn" (click)="open('edit', row)">Edit Request</button>
            </div>
          } @else {
            <form class="product-form" #form="ngForm" (ngSubmit)="form.valid && save(row)">
              <div class="form-row">
                <label for="customer">Customer</label>
                <select id="customer" name="customer" [(ngModel)]="row.CustomerID">
                  @if (!customerMap().has(row.CustomerID ?? 0)) { <option [ngValue]="row.CustomerID">{{ nameOf(row) }}</option> }
                  @for (item of customers(); track item.CustomerID) { <option [ngValue]="item.CustomerID">#{{ item.CustomerID }} - {{ item.FullName }}</option> }
                </select>
              </div>
              <div class="two-columns">
                <div class="form-row"><label for="order">Order ID</label><input id="order" name="order" type="number" min="0" placeholder="Optional" [(ngModel)]="row.OrderID" /></div>
                <div class="form-row">
                  <label for="type">Request type</label>
                  <select id="type" name="type" [(ngModel)]="row.RequestType">
                    @for (item of typeOptions(); track item) { <option [value]="item">{{ item }}</option> }
                  </select>
                </div>
              </div>
              <div class="two-columns">
                <div class="form-row"><label for="status">Status</label><select id="status" name="status" [(ngModel)]="row.RequestStatus"><option>Open</option><option>InReview</option><option>PendingCustomer</option><option>Resolved</option></select></div>
                <div class="form-row"><label for="created">Created at</label><input id="created" name="created" type="datetime-local" [ngModel]="row.CreatedAt.slice(0, 16)" (ngModelChange)="row.CreatedAt = $event" required /></div>
              </div>
              <div class="form-row"><label for="content">Request content</label><textarea id="content" name="content" rows="5" [(ngModel)]="row.RequestContent" required></textarea></div>
              <div class="product-form-actions">
                <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
                <button type="submit" class="primary-btn">{{ m.mode === 'add' ? 'Add Request' : 'Save Changes' }}</button>
              </div>
            </form>
          }
        </admin-modal>
      }
    </admin-section>
  `,
})
export class SupportRequestsPage extends ListPage<SupportRequest> {
  protected readonly dataset = 'SupportRequest';
  protected readonly tabs = CUSTOMER_TABS;
  protected readonly shortDate = shortDate;
  protected readonly status = signal('all');
  protected readonly type = signal('all');
  protected readonly customers = signal<Customer[]>([]);
  protected readonly customerMap = computed(() => new Map(this.customers().map((customer) => [customer.CustomerID, customer])));
  protected readonly statuses = computed(() => distinct(this.rows(), (row) => row.RequestStatus));
  protected readonly types = computed(() => distinct(this.rows(), (row) => row.RequestType));
  protected readonly typeOptions = computed(() => [...new Set(['Support', 'Feedback', 'Refund', 'Return', ...this.types()])]);

  protected readonly stats = computed<Stat[]>(() => {
    const count = (...statuses: string[]) => this.rows().filter((row) => statuses.includes(row.RequestStatus)).length;
    return [
      { label: 'Total Requests', value: this.rows().length, note: 'All customer requests', icon: 'fa-regular fa-circle-question' },
      { label: 'Open', value: count('Open'), note: 'Not resolved yet', icon: 'fa-solid fa-inbox', color: 'gold' },
      { label: 'In Review', value: count('InReview', 'PendingCustomer'), note: 'Being handled', icon: 'fa-solid fa-hourglass-half', color: 'brown' },
      { label: 'Resolved', value: count('Resolved'), note: 'Completed support items', icon: 'fa-solid fa-circle-check' },
    ];
  });

  protected override defaultSort = (a: SupportRequest, b: SupportRequest) => b.RequestID - a.RequestID;

  protected override async loadRelated(): Promise<void> {
    this.customers.set(await this.api.list<Customer>('Customers'));
  }

  protected idOf(row: SupportRequest): number {
    return row.RequestID;
  }

  protected code(row: SupportRequest): string {
    return `REQ-${String(row.RequestID).padStart(4, '0')}`;
  }

  protected nameOf(row: SupportRequest): string {
    return row.CustomerName || this.customerMap().get(row.CustomerID ?? 0)?.FullName || (row.CustomerID ? `Customer #${row.CustomerID}` : 'Guest');
  }

  protected emailOf(row: SupportRequest): string {
    return row.CustomerEmail || this.customerMap().get(row.CustomerID ?? 0)?.Email || '';
  }

  protected statusClass(status: string): string {
    if (status === 'Resolved') return 'in';
    return ['Open', 'PendingCustomer'].includes(status) ? 'low' : 'out';
  }

  protected matches(row: SupportRequest, query: string): boolean {
    return (
      (this.status() === 'all' || row.RequestStatus === this.status()) &&
      (this.type() === 'all' || row.RequestType === this.type()) &&
      this.contains(query, row.RequestID, row.CustomerID, row.OrderID, this.nameOf(row), row.RequestType, row.RequestStatus, row.RequestContent)
    );
  }

  protected reset(): void {
    this.search.set('');
    this.globalSearch.set('');
    this.status.set('all');
    this.type.set('all');
  }

  protected add(): void {
    this.open('add', { RequestID: this.nextId(7000), CustomerID: this.customers()[0]?.CustomerID ?? null, OrderID: null, RequestType: 'Support', RequestContent: '', RequestStatus: 'Open', CreatedAt: new Date().toISOString(), ResolvedAt: null });
  }

  protected save(row: SupportRequest): void {
    const resolved = row.RequestStatus === 'Resolved';
    void this.persist({ ...row, OrderID: row.OrderID || null, RequestContent: row.RequestContent.trim(), ResolvedAt: resolved ? (row.ResolvedAt ?? new Date().toISOString().slice(0, 19)) : null });
  }

  protected exportCsv(): void {
    downloadCsv(
      'support-requests.csv',
      ['RequestID', 'CustomerID', 'CustomerName', 'OrderID', 'RequestType', 'RequestContent', 'RequestStatus', 'CreatedAt', 'ResolvedAt'],
      this.filtered().map((row) => [row.RequestID, row.CustomerID, this.nameOf(row), row.OrderID, row.RequestType, row.RequestContent, row.RequestStatus, row.CreatedAt, row.ResolvedAt]),
    );
  }
}
