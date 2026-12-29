import { Component, computed, signal } from '@angular/core';
import { Product } from '../../core/models';
import { vnd } from '../../core/format';
import { distinct, downloadCsv } from '../admin-api';
import { ListPage, inRange } from '../shared/list-page';
import { LIST_UI, PRODUCT_TABS, Stat } from '../shared/ui';

type AdminProduct = Required<Product>;

const DEFAULT_CATEGORIES = ['Nguyên liệu làm bánh', 'Dụng cụ làm bánh', 'Set nguyên liệu'];

@Component({ selector: 'admin-product-list', imports: [...LIST_UI], templateUrl: './product-list.html' })
export class ProductListPage extends ListPage<AdminProduct> {
  protected readonly dataset = 'Products';
  protected readonly tabs = PRODUCT_TABS;
  protected readonly vnd = vnd;
  protected readonly stars = [1, 2, 3, 4, 5];

  protected readonly category = signal('all');
  protected readonly status = signal('all');
  protected readonly minStock = signal<number | null>(null);
  protected readonly maxStock = signal<number | null>(null);
  protected readonly minPrice = signal<number | null>(null);
  protected readonly maxPrice = signal<number | null>(null);
  protected readonly minRating = signal<number | null>(null);
  protected readonly maxRating = signal<number | null>(null);
  protected readonly showFilters = signal(false);

  protected readonly categories = computed(() => distinct(this.rows(), (row) => row.category));
  protected readonly formCategories = computed(() => [...new Set([...this.categories(), ...DEFAULT_CATEGORIES])].sort());
  protected readonly stats = computed<Stat[]>(() => {
    const count = (status: string) => this.rows().filter((row) => this.statusOf(row) === status).length;
    return [
      { label: 'Total Products', value: this.rows().length, note: 'All products in store', icon: 'fa-solid fa-cube' },
      { label: 'In Stock', value: count('In Stock'), note: 'Products available', icon: 'fa-solid fa-box-open', color: 'gold' },
      { label: 'Low Stock', value: count('Low Stock'), note: 'Products running low', icon: 'fa-solid fa-circle-exclamation', color: 'brown' },
      { label: 'Out of Stock', value: count('Out of Stock'), note: 'Products out of stock', icon: 'fa-solid fa-box' },
    ];
  });

  protected override async load(): Promise<void> {
    await super.load();
    // Dataset gốc không có tồn kho và điểm đánh giá: suy ra từ mã sản phẩm như bản cũ
    this.rows.update((rows) =>
      rows.map((row) => ({ ...row, stock: row.stock ?? this.defaultStock(row.id), rating: row.rating ?? Math.min(5, 3 + (row.id % 3)) })),
    );
  }

  private defaultStock(id: number): number {
    if (id % 17 === 0) return 0;
    return id % 5 === 0 ? (id % 4) + 1 : ((id * 7) % 54) + 8;
  }

  protected idOf(row: AdminProduct): number {
    return row.id;
  }

  protected sku(row: AdminProduct): string {
    return `BI-${String(row.id).padStart(4, '0')}`;
  }

  protected statusOf(row: AdminProduct): string {
    if (row.stock <= 0) return 'Out of Stock';
    return row.stock <= 4 ? 'Low Stock' : 'In Stock';
  }

  protected statusClass(row: AdminProduct): string {
    return { 'Out of Stock': 'out', 'Low Stock': 'low' }[this.statusOf(row)] ?? 'in';
  }

  protected override sortValue(row: AdminProduct, key: string): string | number {
    return key === 'status' ? this.statusOf(row) : super.sortValue(row, key);
  }

  protected matches(row: AdminProduct, query: string): boolean {
    return (
      (this.category() === 'all' || row.category === this.category()) &&
      (this.status() === 'all' || this.statusOf(row) === this.status()) &&
      inRange(row.stock, this.minStock(), this.maxStock()) &&
      inRange(row.price, this.minPrice(), this.maxPrice()) &&
      inRange(row.rating, this.minRating(), this.maxRating()) &&
      this.contains(query, row.title, row.category, this.sku(row))
    );
  }

  protected reset(): void {
    this.search.set('');
    this.globalSearch.set('');
    this.category.set('all');
    this.status.set('all');
    for (const field of [this.minStock, this.maxStock, this.minPrice, this.maxPrice, this.minRating, this.maxRating]) field.set(null);
    this.sortKey.set('');
    this.sortAscending.set(true);
  }

  protected add(): void {
    this.open('add', { id: this.nextId(), title: '', category: DEFAULT_CATEGORIES[0], subcategory: '', price: 0, stock: 12, rating: 4, img_path: '' });
  }

  protected save(row: AdminProduct): void {
    void this.persist({ ...row, title: row.title.trim(), img_path: row.img_path.trim().replace(/^\/+/, '') });
  }

  protected exportCsv(): void {
    downloadCsv(
      'bakeit-products.csv',
      ['Product ID', 'SKU', 'Product Name', 'Category', 'Stock', 'Price', 'Status', 'Rating', 'Image'],
      this.filtered().map((p) => [p.id, this.sku(p), p.title, p.category, p.stock, p.price, this.statusOf(p), p.rating, p.img_path]),
    );
  }
}
