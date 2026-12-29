import { Component, computed, signal } from '@angular/core';
import { shortDate } from '../../core/format';
import { Product } from '../../core/models';
import { distinct, downloadCsv } from '../admin-api';
import { ListPage } from '../shared/list-page';
import { InventoryRow } from '../shared/notifications';
import { LIST_UI, PRODUCT_TABS, Stat } from '../shared/ui';

type Batch = InventoryRow['Batches'][number];

@Component({
  selector: 'admin-inventory',
  imports: [...LIST_UI],
  template: `
    <admin-section heading="Product Management" crumb="Inventory Management" [stats]="stats()" [tabs]="tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" aria-label="Search inventory" placeholder="Search inventory..." />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <select class="product-select" [(ngModel)]="status" aria-label="Filter by status">
          <option value="all">All statuses</option>
          @for (item of statuses(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <select class="product-select" [(ngModel)]="category" aria-label="Filter by category">
          <option value="all">All categories</option>
          @for (item of categories(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <button type="button" class="secondary-btn product-action-btn" (click)="exportCsv()"><i class="fa-solid fa-download"></i> Export</button>
        <button type="button" class="primary-btn product-action-btn" (click)="add()"><i class="fa-solid fa-plus"></i> Add Stock</button>
      </div>
      <div class="product-table-wrap">
        <table class="product-table">
          <thead>
            <tr>
              <th adminSort="title" [list]="this">Product</th>
              <th adminSort="ProductID" [list]="this">Product ID</th>
              <th adminSort="Quantity" [list]="this">Quantity</th>
              <th adminSort="LowStockLevel" [list]="this">Low Level</th>
              <th adminSort="Batches" [list]="this">Batches</th>
              <th adminSort="UpdatedAt" [list]="this">Updated</th>
              <th adminSort="status" [list]="this">Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (row of pageRows(); track row.InventoryID) {
              @let product = productOf(row);
              <tr>
                <td>
                  <div class="product-cell">
                    <admin-thumb [src]="product.img_path" [label]="product.title" />
                    <div><h4>{{ product.title }}</h4><p>{{ product.category }}</p></div>
                  </div>
                </td>
                <td>#{{ row.ProductID }}</td>
                <td>{{ row.Quantity }}</td>
                <td>{{ row.LowStockLevel }}</td>
                <td>{{ row.Batches.length }}</td>
                <td>{{ shortDate(row.UpdatedAt) }}</td>
                <td><span class="product-status {{ statusClass(row) }}">{{ statusOf(row) }}</span></td>
                <td>
                  <div class="row-actions">
                    <button type="button" aria-label="Edit inventory" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i></button>
                    <button type="button" aria-label="View inventory info" (click)="open('view', row)"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="8" noun="inventory"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="inventory items" />

      @if (modal(); as m) {
        @let row = m.row;
        <admin-modal outside [heading]="m.mode === 'add' ? 'Add Stock' : m.mode === 'edit' ? 'Edit Inventory Info' : 'Inventory Info'" (closed)="close()">
          @if (m.mode === 'view') {
            <div class="product-detail-grid">
              <span>Inventory ID</span><strong>#{{ row.InventoryID }}</strong>
              <span>Product</span><strong>{{ productOf(row).title }}</strong>
              <span>Product ID</span><strong>#{{ row.ProductID }}</strong>
              <span>Category</span><strong>{{ productOf(row).category }}</strong>
              <span>Quantity</span><strong>{{ row.Quantity }}</strong>
              <span>Low Level</span><strong>{{ row.LowStockLevel }}</strong>
              <span>Status</span><strong>{{ statusOf(row) }}</strong>
              <span>Updated</span><strong>{{ shortDate(row.UpdatedAt) }}</strong>
              <span>Batches</span><strong>{{ row.Batches.length }}</strong>
            </div>
            <div class="category-detail-list">
              @for (batch of row.Batches; track batch.BatchID) {
                <div>
                  <strong>{{ batch.BatchCode }}</strong>
                  <p>Quantity: {{ batch.Quantity }} - Manufacturer: {{ batch.Manufacturer || 'N/A' }}</p>
                  <p>Received: {{ shortDate(batch.ReceivedDate) }} - Expiry: {{ shortDate(batch.ExpiryDate) }} - {{ expiring(batch) ? 'Expiring Soon' : batch.BatchStatus }}</p>
                </div>
              } @empty {
                <div><strong>No batches</strong><p>This inventory record has no batch data yet.</p></div>
              }
            </div>
            <div class="product-form-actions">
              <button type="button" class="secondary-btn" (click)="close()">Close</button>
              <button type="button" class="primary-btn" (click)="open('edit', row)">Edit Inventory</button>
            </div>
          } @else {
            <form class="product-form" #form="ngForm" (ngSubmit)="form.valid && persist(row)">
              <div class="form-row">
                <label for="product">Product</label>
                <select id="product" name="product" [(ngModel)]="row.ProductID" required>
                  @if (!productMap().has(row.ProductID)) { <option [ngValue]="row.ProductID">Product #{{ row.ProductID }}</option> }
                  @for (item of products(); track item.id) { <option [ngValue]="item.id">{{ item.title }} (#{{ item.id }})</option> }
                </select>
              </div>
              <div class="two-columns">
                <div class="form-row"><label for="quantity">Quantity</label><input id="quantity" name="quantity" type="number" min="0" [(ngModel)]="row.Quantity" required /></div>
                <div class="form-row"><label for="low">Low stock level</label><input id="low" name="low" type="number" min="0" [(ngModel)]="row.LowStockLevel" required /></div>
              </div>
              <div class="form-row"><label for="updated">Updated at</label><input id="updated" name="updated" type="datetime-local" [ngModel]="row.UpdatedAt.slice(0, 16)" (ngModelChange)="row.UpdatedAt = $event" required /></div>
              <div class="product-form-actions">
                <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
                <button type="submit" class="primary-btn">{{ m.mode === 'add' ? 'Add Stock' : 'Save Changes' }}</button>
              </div>
            </form>
          }
        </admin-modal>
      }
    </admin-section>
  `,
})
export class InventoryPage extends ListPage<InventoryRow> {
  protected readonly dataset = 'Inventory';
  protected readonly tabs = PRODUCT_TABS;
  protected readonly shortDate = shortDate;
  protected readonly status = signal('all');
  protected readonly category = signal('all');
  protected readonly products = signal<Product[]>([]);
  protected readonly productMap = computed(() => new Map(this.products().map((product) => [product.id, product])));
  protected readonly statuses = computed(() => distinct(this.rows(), (row) => this.statusOf(row)));
  protected readonly categories = computed(() => distinct(this.rows(), (row) => this.productOf(row).category));

  protected readonly stats = computed<Stat[]>(() => {
    const rows = this.rows();
    return [
      { label: 'Tracked Items', value: rows.length, note: 'Products with inventory', icon: 'fa-solid fa-warehouse' },
      { label: 'Total Units', value: rows.reduce((sum, row) => sum + row.Quantity, 0).toLocaleString('en-US'), note: 'Units in warehouse', icon: 'fa-solid fa-boxes-stacked', color: 'gold' },
      { label: 'Low Stock', value: rows.filter((row) => row.Quantity <= row.LowStockLevel).length, note: 'At or below threshold', icon: 'fa-solid fa-circle-exclamation', color: 'brown' },
      { label: 'Expiring Batches', value: rows.flatMap((row) => row.Batches).filter((batch) => this.expiring(batch)).length, note: 'Within next 30 days', icon: 'fa-regular fa-calendar-xmark' },
    ];
  });

  protected override async loadRelated(): Promise<void> {
    const products = await this.api.list<Product>('Products');
    this.products.set(products.sort((a, b) => a.title.localeCompare(b.title, 'vi')));
  }

  protected idOf(row: InventoryRow): number {
    return row.InventoryID;
  }

  protected productOf(row: InventoryRow): Pick<Product, 'title' | 'category' | 'img_path'> {
    return this.productMap().get(row.ProductID) ?? { title: `Product #${row.ProductID}`, category: 'Uncategorized', img_path: '' };
  }

  protected statusOf(row: InventoryRow): string {
    if (row.Quantity <= 0) return 'Out of Stock';
    return row.Quantity <= row.LowStockLevel ? 'Low Stock' : 'Available';
  }

  protected statusClass(row: InventoryRow): string {
    return { 'Out of Stock': 'out', 'Low Stock': 'low' }[this.statusOf(row)] ?? 'in';
  }

  protected expiring(batch: Batch): boolean {
    const days = (new Date(`${batch.ExpiryDate}T00:00:00`).getTime() - Date.now()) / 86_400_000;
    return days >= 0 && days <= 30;
  }

  protected override sortValue(row: InventoryRow, key: string): string | number {
    if (key === 'title') return this.productOf(row).title;
    if (key === 'status') return this.statusOf(row);
    if (key === 'Batches') return row.Batches.length;
    return super.sortValue(row, key);
  }

  protected matches(row: InventoryRow, query: string): boolean {
    const product = this.productOf(row);
    return (
      (this.status() === 'all' || this.statusOf(row) === this.status()) &&
      (this.category() === 'all' || product.category === this.category()) &&
      this.contains(query, row.InventoryID, row.ProductID, product.title, product.category, ...row.Batches.flatMap((batch) => [batch.BatchCode, batch.Manufacturer]))
    );
  }

  protected add(): void {
    this.open('add', { InventoryID: this.nextId(5000), ProductID: this.products()[0]?.id ?? 1, Quantity: 0, LowStockLevel: 10, UpdatedAt: new Date().toISOString(), Batches: [] });
  }

  protected exportCsv(): void {
    downloadCsv(
      'inventory.csv',
      ['InventoryID', 'ProductID', 'ProductName', 'Category', 'Quantity', 'LowStockLevel', 'Batches', 'UpdatedAt', 'Status'],
      this.filtered().map((row) => [row.InventoryID, row.ProductID, this.productOf(row).title, this.productOf(row).category, row.Quantity, row.LowStockLevel, row.Batches.length, row.UpdatedAt, this.statusOf(row)]),
    );
  }
}
