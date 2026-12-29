import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../core/account.service';
import { CartService } from '../../core/cart.service';
import { CatalogService } from '../../core/catalog.service';
import { backgroundImage, plain, price } from '../../core/format';
import { Product } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { ProductCard } from './product-card';

const PAGE_SIZE = 12;

/** Bộ lọc nằm trên URL (category, subcategory, prices, keyword, sort, page) nên chia sẻ link và nút Back đều giữ nguyên. */
@Component({
  selector: 'app-product-list',
  imports: [FormsModule, RouterLink, ProductCard],
  templateUrl: './product-list.html',
  styleUrl: './product-list.css',
})
export class ProductListPage {
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  protected readonly catalog = inject(CatalogService);
  protected readonly price = price;
  protected readonly background = backgroundImage;

  readonly category = input<string>();
  readonly subcategory = input<string>();
  readonly prices = input<string>();
  readonly keyword = input<string>();
  readonly sort = input<string>();
  readonly page = input<string>();

  protected readonly sorts = ['Phổ biến', 'Mới nhất', 'Giá tăng dần', 'Giá giảm dần'];
  protected readonly priceRanges = [
    { value: '0-50000', label: 'Dưới 50.000đ' },
    { value: '50000-100000', label: '50.000đ - 100.000đ' },
    { value: '100000-200000', label: '100.000đ - 200.000đ' },
    { value: '200000-999999999', label: 'Trên 200.000đ' },
  ];

  /** Cây danh mục lấy từ dữ liệu, nên phân loại nào cũng có sản phẩm. */
  protected readonly tree = computed(() => {
    const tree = new Map<string, Set<string>>();
    for (const product of this.catalog.products()) {
      const children = tree.get(product.category) ?? new Set<string>();
      if (product.subcategory) children.add(product.subcategory);
      tree.set(product.category, children);
    }
    return [...tree].map(([name, children]) => ({ name, label: name === 'Set nguyên liệu' ? 'Set nguyên liệu tiện lợi' : name, children: [...children] }));
  });

  protected readonly selectedPrices = computed(() => (this.prices() ?? '').split(',').filter(Boolean));

  protected readonly filtered = computed(() => {
    const ranges = this.selectedPrices().map((range) => range.split('-').map(Number));
    const keyword = plain((this.keyword() ?? '').trim());
    const newIds = this.catalog.newIds();
    const result = this.catalog
      .products()
      .filter(
        (product) =>
          (!this.category() || product.category === this.category()) &&
          (!this.subcategory() || product.subcategory === this.subcategory()) &&
          (!ranges.length || ranges.some(([min, max]) => product.price >= min && product.price <= max)) &&
          (!keyword || plain(product.title).includes(keyword) || plain(product.category).includes(keyword)),
      );
    switch (this.sort()) {
      case 'Giá tăng dần':
        return result.sort((a, b) => a.price - b.price);
      case 'Giá giảm dần':
        return result.sort((a, b) => b.price - a.price);
      case 'Mới nhất':
        return result.sort((a, b) => Number(newIds.has(b.id)) - Number(newIds.has(a.id)) || b.id - a.id);
      default:
        return result;
    }
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  protected readonly currentPage = computed(() => Math.min(Math.max(1, Math.floor(Number(this.page())) || 1), this.totalPages()));
  protected readonly pages = computed(() => Array.from({ length: this.totalPages() }, (_, index) => index + 1));
  protected readonly visible = computed(() => this.filtered().slice((this.currentPage() - 1) * PAGE_SIZE, this.currentPage() * PAGE_SIZE));
  protected readonly summary = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.visible().length ? `Hiển thị ${start + 1} - ${start + this.visible().length} trong tổng số ${this.filtered().length} kết quả` : 'Hiển thị 0 kết quả';
  });
  protected readonly promos = computed(() => this.catalog.products().slice(0, 6));
  protected readonly justAdded = signal<number | null>(null);

  protected readonly request = signal({ ProductName: '', Email: '', Note: '', agree: false });
  protected readonly sending = signal(false);

  protected update(change: Record<string, string | null>): void {
    void this.router.navigate(['/products'], { queryParams: { page: null, ...change }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected choose(category: string | null, subcategory: string | null = null): void {
    this.update({ category, subcategory });
  }

  protected togglePrice(value: string, checked: boolean): void {
    const next = checked ? [...this.selectedPrices(), value] : this.selectedPrices().filter((item) => item !== value);
    this.update({ prices: next.join(',') || null });
  }

  protected clearFilters(): void {
    this.update({ category: null, subcategory: null, prices: null, keyword: null });
  }

  protected goTo(page: number, section: HTMLElement): void {
    this.update({ page: page > 1 ? String(page) : null });
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected buy(product: Product): void {
    this.cart.add(product.id);
    this.toast.show('Đã thêm sản phẩm vào giỏ hàng');
    this.justAdded.set(product.id);
    setTimeout(() => this.justAdded.set(null), 700);
  }

  protected async sendRequest(form: NgForm): Promise<void> {
    if (form.invalid || this.sending()) return;
    const { ProductName, Email, Note } = this.request();
    this.sending.set(true);
    try {
      await firstValueFrom(this.http.post('/api/product-requests', { ProductName: ProductName.trim(), Email: Email.trim(), Note: Note.trim() }));
      this.toast.show('Bake it đã lắng nghe! Chờ phản hồi của chúng mình qua mail nhé ❤️');
      form.resetForm({ ProductName: '', Email: '', Note: '', agree: false });
    } catch (error) {
      this.toast.show(errorMessage(error, 'Không gửi được yêu cầu. Vui lòng thử lại.'));
    } finally {
      this.sending.set(false);
    }
  }
}
