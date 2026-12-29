import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { CatalogService } from '../../core/catalog.service';
import { backgroundImage, price } from '../../core/format';

@Component({ selector: 'app-cart', imports: [RouterLink], templateUrl: './cart.html', styleUrl: './cart.css' })
export class CartPage {
  private readonly router = inject(Router);
  protected readonly cart = inject(CartService);
  protected readonly catalog = inject(CatalogService);
  protected readonly price = price;
  protected readonly background = backgroundImage;

  protected readonly selectedCount = computed(() => this.cart.selectedLines().reduce((sum, line) => sum + line.qty, 0));
  protected readonly allSelected = computed(() => this.cart.selectedLines().length === this.cart.lines().length);
  protected readonly someSelected = computed(() => this.cart.selectedLines().length > 0 && !this.allSelected());

  protected selectAll(checked: boolean): void {
    this.cart.select(checked ? this.cart.lines().map((line) => line.id) : []);
  }

  protected setQuantity(id: number, input: HTMLInputElement): void {
    this.cart.setQty(id, input.valueAsNumber);
    // Giá trị không hợp lệ được đưa về số lượng đang lưu
    input.value = String(this.cart.lines().find((line) => line.id === id)?.qty ?? 1);
  }

  protected deleteSelected(): void {
    this.cart.remove(...this.cart.selectedLines().map((line) => line.id));
  }

  protected checkout(): void {
    void this.router.navigateByUrl('/checkout');
  }
}
