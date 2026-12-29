import { Location } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { CatalogService } from '../../core/catalog.service';
import { backgroundImage, price } from '../../core/format';
import { Product } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { ProductCard } from './product-card';
import { sampleReviews, stars } from './reviews';

@Component({
  selector: 'app-product-detail',
  imports: [FormsModule, RouterLink, ProductCard],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.css',
})
export class ProductDetailPage {
  readonly id = input.required<string>();
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  protected readonly catalog = inject(CatalogService);
  protected readonly price = price;
  protected readonly background = backgroundImage;
  protected readonly stars = stars;

  protected readonly product = computed(() => this.catalog.byId().get(Number(this.id())));
  protected readonly quantity = linkedSignal({ source: this.id, computation: () => 1 });
  protected readonly question = signal('');

  protected readonly reviews = computed(() => {
    const product = this.product();
    const list = product ? sampleReviews(product) : [];
    const average = list.reduce((sum, review) => sum + review.rating, 0) / (list.length || 1);
    const bars = [5, 4, 3].map((rating) => ({ rating, percent: Math.round((list.filter((review) => review.rating === rating).length / (list.length || 1)) * 100) }));
    return { list, bars, average: average.toFixed(1), stars: stars(Math.round(average)) };
  });

  /** 4 sản phẩm cùng danh mục, thiếu thì bù bằng sản phẩm khác. */
  protected readonly related = computed(() => {
    const product = this.product();
    if (!product) return [];
    const others = this.catalog.products().filter((item) => item.id !== product.id);
    const same = others.filter((item) => item.category === product.category);
    return [...same, ...others.filter((item) => !same.includes(item))].slice(0, 4);
  });

  constructor() {
    const title = inject(Title);
    effect(() => {
      const product = this.product();
      if (product) title.setTitle(`${product.title} - Bake it!`);
    });
  }

  protected setQuantity(value: number): void {
    this.quantity.set(Math.max(1, Math.floor(Number(value)) || 1));
  }

  protected add(product: Product): void {
    this.cart.add(product.id, this.quantity());
    this.toast.show(`Đã thêm ${this.quantity()} "${product.title}" vào giỏ hàng! 🛒`);
  }

  protected buyNow(product: Product): void {
    this.cart.add(product.id, this.quantity());
    void this.router.navigateByUrl('/checkout');
  }

  protected ask(): void {
    if (!this.question().trim()) return;
    this.question.set('');
    this.toast.show('Câu hỏi của bạn đã được gửi. Bake it! sẽ phản hồi qua mail nhé!');
  }

  protected back(): void {
    if (history.length > 1) this.location.back();
    else void this.router.navigateByUrl('/products');
  }
}
