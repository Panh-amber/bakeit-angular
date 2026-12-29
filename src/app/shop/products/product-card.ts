import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { backgroundImage, price } from '../../core/format';
import { Product } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink],
  styleUrl: './product-card.css',
  template: `
    @let item = product();
    <a class="product-card-link" [routerLink]="['/products', item.id]">
      <div class="product-card-media">
        <div class="product-card-img" [style.background-image]="background(item.img_path)"></div>
        @if (isNew()) { <span class="product-card-badge">Mới</span> }
      </div>
      <h4 class="product-card-title" [title]="item.title">{{ item.title }}</h4>
      <div class="product-card-brand">Danh mục: <span>{{ item.category }}</span></div>
    </a>
    <div class="product-card-footer">
      <div class="product-card-price">{{ price(item.price) }}</div>
      <button type="button" class="product-card-btn" [class.added]="added()" [attr.aria-label]="'Thêm ' + item.title + ' vào giỏ'" (click)="add(item)">{{ added() ? '✓' : '+' }}</button>
    </div>
  `,
})
export class ProductCard {
  readonly product = input.required<Product>();
  readonly isNew = input(false);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  protected readonly added = signal(false);
  protected readonly price = price;
  protected readonly background = backgroundImage;

  protected add(product: Product): void {
    this.cart.add(product.id);
    this.toast.show('Đã thêm sản phẩm vào giỏ hàng! 🛒');
    this.added.set(true);
    setTimeout(() => this.added.set(false), 700);
  }
}
