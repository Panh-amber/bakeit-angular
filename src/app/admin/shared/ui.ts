import { Component, ViewEncapsulation, computed, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AdminNotification } from './notifications';

export interface Stat {
  label: string;
  value: string | number;
  note: string;
  icon: string;
  color?: 'blue' | 'gold' | 'brown';
}
export interface Tab {
  label: string;
  link: string;
}

export const PRODUCT_TABS: Tab[] = [
  { label: 'Product List', link: '/admin/products' },
  { label: 'Category Management', link: '/admin/products/categories' },
  { label: 'Attribute Management', link: '/admin/products/attributes' },
  { label: 'Price Management', link: '/admin/products/prices' },
  { label: 'Product Batch', link: '/admin/products/batches' },
  { label: 'Inventory Management', link: '/admin/products/inventory' },
];
export const ORDER_TABS: Tab[] = [
  { label: 'Order List', link: '/admin/orders' },
  { label: 'Tracking', link: '/admin/orders/tracking' },
  { label: 'Returns & Refunds', link: '/admin/orders/returns' },
  { label: 'Payment Review', link: '/admin/orders/payments' },
];
export const CUSTOMER_TABS: Tab[] = [
  { label: 'Customer List', link: '/admin/customers' },
  { label: 'Support Requests', link: '/admin/customers/support' },
  { label: 'Cart', link: '/admin/customers/carts' },
  { label: 'Cart Item', link: '/admin/customers/cart-items' },
];

const contents = { style: 'display: contents' };

/** Khung trang danh sách: thanh trên, breadcrumb, 4 thẻ số liệu và các tab con. */
@Component({
  selector: 'admin-section',
  host: contents,
  imports: [FormsModule, RouterLink, RouterLinkActive, AdminNotification],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="product-topbar">
      <h1>{{ heading() }}</h1>
      <div class="topbar-spacer"></div>
      <div class="search-box product-global-search">
        <input type="search" [(ngModel)]="search" aria-label="Search anything" placeholder="Search anything..." />
        <i class="fa-solid fa-magnifying-glass"></i>
      </div>
      <admin-notification />
    </div>
    <div class="breadcrumb">
      <a routerLink="/admin/dashboard">Home</a><i class="fa-solid fa-chevron-right"></i>
      <span>{{ heading() }}</span><i class="fa-solid fa-chevron-right"></i><strong>{{ crumb() }}</strong>
    </div>
    <section class="product-stats-grid">
      @for (stat of stats(); track stat.label) {
        <article class="product-stat-card">
          <div class="stat-icon {{ stat.color ?? 'blue' }}"><i class="{{ stat.icon }}"></i></div>
          <div>
            <p>{{ stat.label }}</p>
            <h2>{{ stat.value }}</h2>
            <span>{{ stat.note }}</span>
          </div>
        </article>
      }
    </section>
    <section class="product-panel">
      <div class="product-tabs" [attr.aria-label]="heading() + ' sections'">
        @for (tab of tabs(); track tab.link) {
          <a [routerLink]="tab.link" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">{{ tab.label }}</a>
        }
      </div>
      <ng-content />
    </section>
    <ng-content select="[outside]" />
  `,
})
export class AdminSection {
  readonly heading = input.required<string>();
  readonly crumb = input.required<string>();
  readonly stats = input.required<Stat[]>();
  readonly tabs = input.required<Tab[]>();
  readonly search = model('');
}

/** Phân trang: tối đa 5 số trang quanh trang hiện tại. */
@Component({
  selector: 'admin-pager',
  host: contents,
  template: `
    <div class="product-pagination">
      <p>Showing {{ from() }} to {{ to() }} of {{ total() }} {{ noun() }}</p>
      <div class="pagination-controls">
        <button type="button" aria-label="First page" [disabled]="page() === 1" (click)="page.set(1)"><i class="fa-solid fa-angles-left"></i></button>
        <button type="button" aria-label="Previous page" [disabled]="page() === 1" (click)="page.set(page() - 1)"><i class="fa-solid fa-chevron-left"></i></button>
        @for (number of numbers(); track number) {
          <button type="button" [class.active]="number === page()" [attr.aria-current]="number === page() ? 'page' : null" (click)="page.set(number)">{{ number }}</button>
        }
        <button type="button" aria-label="Next page" [disabled]="page() === pages()" (click)="page.set(page() + 1)"><i class="fa-solid fa-chevron-right"></i></button>
        <button type="button" aria-label="Last page" [disabled]="page() === pages()" (click)="page.set(pages())"><i class="fa-solid fa-angles-right"></i></button>
      </div>
    </div>
  `,
})
export class Pager {
  readonly page = model.required<number>();
  readonly total = input.required<number>();
  readonly noun = input('rows');
  readonly size = input(8);
  readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.size())));
  readonly from = computed(() => (this.total() ? (this.page() - 1) * this.size() + 1 : 0));
  readonly to = computed(() => Math.min(this.page() * this.size(), this.total()));
  readonly numbers = computed(() => {
    const last = Math.min(this.pages(), Math.max(1, this.page() - 2) + 4);
    const first = Math.max(1, last - 4);
    return Array.from({ length: last - first + 1 }, (_, i) => first + i);
  });
}

/** Tiêu đề cột bấm để sắp xếp. */
@Component({
  selector: 'th[adminSort]',
  host: { '[attr.aria-sort]': 'active() ? (list().sortAscending() ? "ascending" : "descending") : null' },
  template: `
    <button type="button" class="sort-header" [class.active]="active()" (click)="list().sortBy(adminSort())">
      <ng-content />
      <i class="fa-solid" [class.fa-sort]="!active()" [class.fa-sort-up]="active() && list().sortAscending()" [class.fa-sort-down]="active() && !list().sortAscending()"></i>
    </button>
  `,
})
export class SortHeader {
  readonly adminSort = input.required<string>();
  readonly list = input.required<{ sortKey(): string; sortAscending(): boolean; sortBy(key: string): void }>();
  protected readonly active = computed(() => this.list().sortKey() === this.adminSort());
}

/** Dòng thông báo khi bảng trống, đang tải hoặc tải lỗi. */
@Component({
  selector: 'tr[adminEmpty]',
  template: `
    <td [attr.colspan]="span()">
      <div class="empty-state">
        @switch (state()) {
          @case ('loading') { <i class="fa-solid fa-spinner fa-spin"></i><h3>Loading {{ noun() }}...</h3> }
          @case ('error') { <i class="fa-solid fa-triangle-exclamation"></i><h3>Cannot load {{ noun() }}</h3><p>Please check that the API server is running.</p> }
          @default { <i class="fa-regular fa-folder-open"></i><h3>No {{ noun() }} found</h3><p>Try another keyword or filter.</p> }
        }
      </div>
    </td>
  `,
})
export class EmptyRow {
  readonly state = input.required<'loading' | 'ready' | 'error'>();
  readonly span = input.required<number>();
  readonly noun = input('data');
}

/** Hộp thoại của các trang bán hàng. Đóng bằng nút X, phím Esc hoặc bấm ra ngoài. */
@Component({
  selector: 'admin-modal',
  host: { style: 'display: contents', '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <div class="product-modal-backdrop" (mousedown)="backdrop($event)">
      <section class="product-modal" role="dialog" aria-modal="true" [attr.aria-label]="heading()">
        <div class="product-modal-header">
          <h2>{{ heading() }}</h2>
          <button type="button" aria-label="Close modal" (click)="closed.emit()"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <ng-content />
      </section>
    </div>
  `,
})
export class Modal {
  readonly heading = input.required<string>();
  readonly closed = output<void>();

  protected backdrop(event: Event): void {
    if (event.target === event.currentTarget) this.closed.emit();
  }
}

/** Hộp thoại của các trang nội dung (kiểu .modal-card, có chân nút). */
@Component({
  selector: 'content-modal',
  host: { style: 'display: contents', '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <div class="modal-overlay show-modal" (mousedown)="backdrop($event)">
      <div class="modal-card content-modal-card" role="dialog" aria-modal="true" [attr.aria-label]="heading()">
        <div class="modal-header">
          <h2>{{ heading() }}</h2>
          <button class="close-btn" type="button" aria-label="Close modal" (click)="closed.emit()"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div><ng-content /></div>
        <div class="modal-footer"><ng-content select="[footer]" /></div>
      </div>
    </div>
  `,
})
export class ContentModal {
  readonly heading = input.required<string>();
  readonly closed = output<void>();

  protected backdrop(event: Event): void {
    if (event.target === event.currentTarget) this.closed.emit();
  }
}

/** Ảnh nhỏ của sản phẩm; không có ảnh thì hiện chữ cái đầu. */
@Component({
  selector: 'admin-thumb',
  host: contents,
  template: `
    <div class="product-thumb">
      @if (src() && !broken()) { <img [src]="'/' + src()" [alt]="label()" loading="lazy" (error)="broken.set(true)" /> }
      @else { <span style="display: grid">{{ initial() }}</span> }
    </div>
  `,
})
export class Thumb {
  readonly src = input<string | undefined>('');
  readonly label = input('');
  readonly initial = computed(() => this.label().charAt(0).toUpperCase() || 'P');
  protected readonly broken = signal(false);
}

/** Thanh trên của các trang nội dung và cài đặt. */
@Component({
  selector: 'content-topbar',
  host: contents,
  imports: [FormsModule, AdminNotification],
  template: `
    <div class="topbar">
      <div class="search-box">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input type="search" [(ngModel)]="search" [placeholder]="placeholder()" [attr.aria-label]="placeholder()" />
      </div>
      <admin-notification />
    </div>
  `,
})
export class ContentTopbar {
  readonly search = model('');
  readonly placeholder = input('Search content...');
}

export const LIST_UI = [FormsModule, AdminSection, Pager, SortHeader, EmptyRow, Modal, Thumb] as const;
