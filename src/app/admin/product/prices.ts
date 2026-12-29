import { Component, computed, signal } from '@angular/core';
import { vnd } from '../../core/format';
import { distinct, downloadCsv } from '../admin-api';
import { ListPage, inRange } from '../shared/list-page';
import { LIST_UI, PRODUCT_TABS, Stat } from '../shared/ui';

interface Price {
  ProductID: number;
  ProductName: string;
  CategoryName: string;
  Price: number;
  ProductStatus: string;
}

@Component({
  selector: 'admin-prices',
  imports: [...LIST_UI],
  template: `
    <admin-section heading="Product Management" crumb="Price Management" [stats]="stats()" [tabs]="tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" aria-label="Search price" placeholder="Search price..." />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <select class="product-select" [(ngModel)]="category" aria-label="Filter by category">
          <option value="all">All categories</option>
          @for (item of categories(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <select class="product-select" [(ngModel)]="status" aria-label="Filter by status">
          <option value="all">All statuses</option>
          @for (item of statuses(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <button type="button" class="secondary-btn product-action-btn" [class.active]="showFilters()" [attr.aria-expanded]="showFilters()" (click)="showFilters.set(!showFilters())"><i class="fa-solid fa-filter"></i> Filter</button>
        <button type="button" class="secondary-btn product-action-btn" (click)="exportCsv()"><i class="fa-solid fa-download"></i> Export</button>
        <button type="button" class="primary-btn product-action-btn" [disabled]="!rows().length" (click)="open('edit', filtered()[0] ?? rows()[0])"><i class="fa-solid fa-pen-to-square"></i> Update Price</button>
      </div>
      <div class="product-filter-panel" [hidden]="!showFilters()">
        <label><span>Min price</span><input type="number" min="0" step="1000" placeholder="0" [(ngModel)]="minPrice" /></label>
        <label><span>Max price</span><input type="number" min="0" step="1000" placeholder="Any" [(ngModel)]="maxPrice" /></label>
        <button type="button" class="secondary-btn product-action-btn" (click)="reset()"><i class="fa-solid fa-rotate-left"></i> Reset</button>
      </div>
      <div class="product-table-wrap">
        <table class="product-table">
          <thead>
            <tr>
              <th adminSort="ProductName" [list]="this">Product</th>
              <th adminSort="CategoryName" [list]="this">Category</th>
              <th adminSort="Price" [list]="this">Price</th>
              <th adminSort="ProductStatus" [list]="this">Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (row of pageRows(); track row.ProductID) {
              <tr>
                <td>
                  <div class="product-cell">
                    <div class="category-thumb">{{ row.ProductName.charAt(0).toUpperCase() }}</div>
                    <div><h4>{{ row.ProductName }}</h4><p>ProductID: {{ row.ProductID }}</p></div>
                  </div>
                </td>
                <td>{{ row.CategoryName }}</td>
                <td><strong>{{ vnd(row.Price) }}</strong></td>
                <td><span class="product-status {{ statusClass(row.ProductStatus) }}">{{ row.ProductStatus }}</span></td>
                <td>
                  <div class="row-actions">
                    <button type="button" aria-label="Edit price" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i></button>
                    <button type="button" aria-label="View price info" (click)="open('view', row)"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="5" noun="prices"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="prices" />

      @if (modal(); as m) {
        @let row = m.row;
        <admin-modal outside [heading]="m.mode === 'view' ? 'Price Info' : 'Update Price'" (closed)="close()">
          @if (m.mode === 'view') {
            <div class="product-detail-grid">
              <span>Product ID</span><strong>{{ row.ProductID }}</strong>
              <span>Product</span><strong>{{ row.ProductName }}</strong>
              <span>Category</span><strong>{{ row.CategoryName }}</strong>
              <span>Price</span><strong>{{ vnd(row.Price) }}</strong>
              <span>Status</span><strong>{{ row.ProductStatus }}</strong>
            </div>
            <div class="product-form-actions">
              <button type="button" class="secondary-btn" (click)="close()">Close</button>
              <button type="button" class="primary-btn" (click)="open('edit', row)">Update Price</button>
            </div>
          } @else {
            <form class="product-form" #form="ngForm" (ngSubmit)="form.valid && persist(row)">
              <div class="form-row">
                <label for="product">Product</label>
                <select id="product" name="product" [ngModel]="row.ProductID" (ngModelChange)="pick($event)" required>
                  @for (item of rows(); track item.ProductID) { <option [ngValue]="item.ProductID">#{{ item.ProductID }} - {{ item.ProductName }}</option> }
                </select>
              </div>
              <div class="two-columns">
                <div class="form-row"><label for="price">Price</label><input id="price" name="price" type="number" min="0" step="1000" [(ngModel)]="row.Price" required /></div>
                <div class="form-row">
                  <label for="status">Status</label>
                  <select id="status" name="status" [(ngModel)]="row.ProductStatus"><option>Active</option><option>Hidden</option><option>Draft</option></select>
                </div>
              </div>
              <div class="product-form-actions">
                <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
                <button type="submit" class="primary-btn">Save Price</button>
              </div>
            </form>
          }
        </admin-modal>
      }
    </admin-section>
  `,
})
export class PricesPage extends ListPage<Price> {
  protected readonly dataset = 'ProductPrices';
  protected readonly tabs = PRODUCT_TABS;
  protected readonly vnd = vnd;
  override readonly sortKey = signal('Price');
  protected readonly category = signal('all');
  protected readonly status = signal('all');
  protected readonly minPrice = signal<number | null>(null);
  protected readonly maxPrice = signal<number | null>(null);
  protected readonly showFilters = signal(false);
  protected readonly categories = computed(() => distinct(this.rows(), (row) => row.CategoryName));
  protected readonly statuses = computed(() => distinct(this.rows(), (row) => row.ProductStatus));

  protected readonly stats = computed<Stat[]>(() => {
    const prices = this.rows().map((row) => row.Price).filter((price) => price > 0);
    const average = prices.length ? Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length) : 0;
    return [
      { label: 'Priced Products', value: prices.length, note: 'Products with price values', icon: 'fa-solid fa-tags' },
      { label: 'Average Price', value: vnd(average), note: 'Across current catalog', icon: 'fa-solid fa-chart-line', color: 'gold' },
      { label: 'Highest Price', value: vnd(Math.max(0, ...prices)), note: 'Most expensive product', icon: 'fa-solid fa-arrow-trend-up', color: 'brown' },
      { label: 'Active Prices', value: this.rows().filter((row) => row.ProductStatus === 'Active').length, note: 'Visible product prices', icon: 'fa-solid fa-circle-check' },
    ];
  });

  protected idOf(row: Price): number {
    return row.ProductID;
  }

  protected statusClass(status: string): string {
    return { Hidden: 'out', Draft: 'low' }[status] ?? 'in';
  }

  protected matches(row: Price, query: string): boolean {
    return (
      (this.category() === 'all' || row.CategoryName === this.category()) &&
      (this.status() === 'all' || row.ProductStatus === this.status()) &&
      inRange(row.Price, this.minPrice(), this.maxPrice()) &&
      this.contains(query, row.ProductID, row.ProductName, row.CategoryName, row.ProductStatus)
    );
  }

  protected pick(id: number): void {
    const row = this.rows().find((item) => item.ProductID === id);
    if (row) this.open('edit', row);
  }

  protected reset(): void {
    this.search.set('');
    this.globalSearch.set('');
    this.category.set('all');
    this.status.set('all');
    this.minPrice.set(null);
    this.maxPrice.set(null);
  }

  protected exportCsv(): void {
    downloadCsv(
      'product-prices.csv',
      ['ProductID', 'ProductName', 'CategoryName', 'Price', 'ProductStatus'],
      this.filtered().map((row) => [row.ProductID, row.ProductName, row.CategoryName, row.Price, row.ProductStatus]),
    );
  }
}
