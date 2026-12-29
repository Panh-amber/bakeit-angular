import { Component, computed, signal } from '@angular/core';
import { Product } from '../../core/models';
import { distinct, downloadCsv } from '../admin-api';
import { ListPage } from '../shared/list-page';
import { LIST_UI, PRODUCT_TABS, Stat } from '../shared/ui';

interface Attribute {
  AttributeID: number;
  ProductID: number;
  AttributeName: string;
  AttributeValue: string;
}

@Component({
  selector: 'admin-attributes',
  imports: [...LIST_UI],
  template: `
    <admin-section heading="Product Management" crumb="Attribute Management" [stats]="stats()" [tabs]="tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" aria-label="Search attribute" placeholder="Search attribute..." />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <select class="product-select" [(ngModel)]="name" aria-label="Filter by attribute name">
          <option value="all">All attributes</option>
          @for (item of names(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
        <select class="product-select" [(ngModel)]="productId" aria-label="Filter by product">
          <option value="all">All products</option>
          @for (item of products(); track item.id) { <option [value]="item.id">#{{ item.id }} - {{ item.title }}</option> }
        </select>
        <button type="button" class="secondary-btn product-action-btn" (click)="reset()"><i class="fa-solid fa-rotate-left"></i> Reset</button>
        <button type="button" class="secondary-btn product-action-btn" (click)="exportCsv()"><i class="fa-solid fa-download"></i> Export</button>
        <button type="button" class="primary-btn product-action-btn" (click)="add()"><i class="fa-solid fa-plus"></i> Add Attribute</button>
      </div>
      <div class="product-table-wrap">
        <table class="product-table">
          <thead>
            <tr>
              <th adminSort="AttributeID" [list]="this">Attribute ID</th>
              <th adminSort="ProductID" [list]="this">Product</th>
              <th adminSort="AttributeName" [list]="this">Attribute Name</th>
              <th>Attribute Value</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (row of pageRows(); track row.AttributeID) {
              <tr>
                <td><strong>{{ code(row) }}</strong></td>
                <td>
                  <div class="product-cell">
                    <div class="category-thumb">{{ categoryOf(row.ProductID).charAt(0) }}</div>
                    <div><h4>{{ labelOf(row.ProductID) }}</h4><p>ProductID: {{ row.ProductID }}</p></div>
                  </div>
                </td>
                <td><span class="category-sub">{{ row.AttributeName }}</span></td>
                <td class="category-description">{{ row.AttributeValue }}</td>
                <td>
                  <div class="row-actions">
                    <button type="button" aria-label="Edit attribute" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i></button>
                    <button type="button" aria-label="View attribute info" (click)="open('view', row)"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                    <button type="button" aria-label="Delete attribute" (click)="removeRow(row, 'Delete this product attribute?')"><i class="fa-regular fa-trash-can"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="5" noun="attributes"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="attributes" />

      @if (modal(); as m) {
        @let row = m.row;
        <admin-modal outside [heading]="m.mode === 'add' ? 'Add Attribute' : m.mode === 'edit' ? 'Edit Attribute Info' : 'Attribute Info'" (closed)="close()">
          @if (m.mode === 'view') {
            <div class="product-detail-grid">
              <span>Attribute ID</span><strong>{{ code(row) }}</strong>
              <span>Product ID</span><strong>{{ row.ProductID }}</strong>
              <span>Product</span><strong>{{ labelOf(row.ProductID) }}</strong>
              <span>Category</span><strong>{{ categoryOf(row.ProductID) }}</strong>
              <span>Attribute Name</span><strong>{{ row.AttributeName }}</strong>
              <span>Attribute Value</span><strong>{{ row.AttributeValue }}</strong>
            </div>
            <div class="product-form-actions">
              <button type="button" class="secondary-btn" (click)="close()">Close</button>
              <button type="button" class="primary-btn" (click)="open('edit', row)">Edit Attribute</button>
            </div>
          } @else {
            <form class="product-form" #form="ngForm" (ngSubmit)="form.valid && save(row)">
              <div class="form-row">
                <label for="product">Product</label>
                <select id="product" name="product" [(ngModel)]="row.ProductID" required>
                  @for (item of products(); track item.id) { <option [ngValue]="item.id">#{{ item.id }} - {{ item.title }}</option> }
                </select>
              </div>
              <div class="two-columns">
                <div class="form-row"><label for="name">Attribute name</label><input id="name" name="name" [(ngModel)]="row.AttributeName" placeholder="Color, Weight, Material..." required /></div>
                <div class="form-row"><label for="value">Attribute value</label><input id="value" name="value" [(ngModel)]="row.AttributeValue" placeholder="Red, 500g, Stainless steel..." required /></div>
              </div>
              <div class="product-form-actions">
                <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
                <button type="submit" class="primary-btn">{{ m.mode === 'add' ? 'Add Attribute' : 'Save Changes' }}</button>
              </div>
            </form>
          }
        </admin-modal>
      }
    </admin-section>
  `,
})
export class AttributesPage extends ListPage<Attribute> {
  protected readonly dataset = 'ProductAttributes';
  protected readonly tabs = PRODUCT_TABS;
  protected readonly products = signal<Product[]>([]);
  private readonly productMap = computed(() => new Map(this.products().map((product) => [product.id, product])));
  protected readonly name = signal('all');
  protected readonly productId = signal('all');
  protected readonly names = computed(() => distinct(this.rows(), (row) => row.AttributeName));

  protected readonly stats = computed<Stat[]>(() => {
    const mapped = new Set(this.rows().map((row) => row.ProductID)).size;
    return [
      { label: 'Total Attributes', value: this.rows().length, note: 'Rows in PRODUCTATTRIBUTE', icon: 'fa-solid fa-tags' },
      { label: 'Products Mapped', value: mapped, note: 'Products with attributes', icon: 'fa-solid fa-cube', color: 'gold' },
      { label: 'Attribute Types', value: this.names().length, note: 'Unique attribute names', icon: 'fa-solid fa-list-check', color: 'brown' },
      { label: 'Avg Per Product', value: mapped ? (this.rows().length / mapped).toFixed(1) : '0', note: 'Attribute rows per product', icon: 'fa-solid fa-layer-group' },
    ];
  });

  protected override defaultSort = (a: Attribute, b: Attribute) =>
    a.AttributeName.localeCompare(b.AttributeName, 'vi', { sensitivity: 'base' }) || a.ProductID - b.ProductID || a.AttributeID - b.AttributeID;

  protected override async loadRelated(): Promise<void> {
    this.products.set(await this.api.list<Product>('Products'));
  }

  protected idOf(row: Attribute): number {
    return row.AttributeID;
  }

  protected code(row: Attribute): string {
    return `ATTR-${String(row.AttributeID).padStart(4, '0')}`;
  }

  protected labelOf(id: number): string {
    return this.productMap().get(id)?.title ?? `Product #${id}`;
  }

  protected categoryOf(id: number): string {
    return this.productMap().get(id)?.category ?? 'Unknown';
  }

  protected matches(row: Attribute, query: string): boolean {
    return (
      (this.name() === 'all' || row.AttributeName === this.name()) &&
      (this.productId() === 'all' || String(row.ProductID) === this.productId()) &&
      this.contains(query, row.AttributeID, row.ProductID, row.AttributeName, row.AttributeValue, this.labelOf(row.ProductID), this.categoryOf(row.ProductID))
    );
  }

  protected reset(): void {
    this.search.set('');
    this.globalSearch.set('');
    this.name.set('all');
    this.productId.set('all');
  }

  protected add(): void {
    this.open('add', { AttributeID: this.nextId(), ProductID: this.products()[0]?.id ?? 1, AttributeName: '', AttributeValue: '' });
  }

  protected save(row: Attribute): void {
    void this.persist({ ...row, AttributeName: row.AttributeName.trim(), AttributeValue: row.AttributeValue.trim() });
  }

  protected exportCsv(): void {
    downloadCsv(
      'product-attributes.csv',
      ['AttributeID', 'ProductID', 'ProductName', 'AttributeName', 'AttributeValue'],
      this.filtered().map((row) => [row.AttributeID, row.ProductID, this.labelOf(row.ProductID), row.AttributeName, row.AttributeValue]),
    );
  }
}
