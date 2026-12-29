import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AccountService, errorMessage } from '../../core/account.service';
import { CartService } from '../../core/cart.service';
import { CatalogService } from '../../core/catalog.service';
import { backgroundImage, price } from '../../core/format';
import { Order } from '../../core/models';
import { Coupon, findCoupon } from './coupon';

type Method = 'COD' | 'MOMO' | 'BANK_QR';

@Component({ selector: 'app-checkout', imports: [FormsModule], templateUrl: './checkout.html', styleUrl: './checkout.css' })
export class CheckoutPage {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly account = inject(AccountService).account;
  protected readonly cart = inject(CartService);
  protected readonly catalog = inject(CatalogService);
  protected readonly price = price;
  protected readonly background = backgroundImage;

  protected readonly methods: { value: Method; label: string }[] = [
    { value: 'COD', label: 'Thanh toán khi nhận hàng (COD)' },
    { value: 'MOMO', label: 'Ví điện tử MoMo' },
    { value: 'BANK_QR', label: 'Chuyển khoản VietQR (Ngân hàng)' },
  ];
  protected readonly receiver = signal({
    fullname: this.account()?.FullName ?? '',
    phone: this.account()?.Phone ?? '',
    email: this.account()?.Email ?? '',
    address: this.account()?.Address ?? '',
    notes: '',
  });
  protected readonly method = signal<Method>('COD');

  protected readonly couponInput = signal('');
  protected readonly couponMessage = signal<{ text: string; ok: boolean } | null>(null);
  private readonly coupon = signal<Coupon | null>(null);
  protected readonly discount = computed(() => this.coupon()?.discount(this.cart.selectedTotal()) ?? 0);
  protected readonly total = computed(() => Math.max(0, this.cart.selectedTotal() - this.discount()));

  /** Mã QR minh họa, số tiền thay đổi theo tổng đơn. */
  protected readonly qr = computed(() =>
    this.method() === 'MOMO'
      ? { text: 'Vui lòng dùng Ví MoMo quét mã bên dưới để thanh toán:', src: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=2026_momo_payment_bakeit_amount_${this.total()}` }
      : { text: 'Mở App Ngân hàng quét mã VietQR để chuyển khoản:', src: `https://img.vietqr.io/image/970415-123456789-compact2.jpg?amount=${this.total()}&addInfo=Thanh%20toan%20don%20hang%20Bake%20It&accountName=BAKE%20IT%20BAKERY` },
  );

  protected readonly error = signal('');
  protected readonly saving = signal(false);
  protected readonly placed = signal<{ code: string; method: Method } | null>(null);

  protected applyCoupon(): void {
    const code = this.couponInput().trim();
    if (!code) {
      this.couponMessage.set({ text: 'Vui lòng nhập mã giảm giá!', ok: false });
      return;
    }
    if (!this.cart.selectedTotal()) {
      this.couponMessage.set({ text: 'Giỏ hàng trống, không thể áp dụng!', ok: false });
      return;
    }
    const coupon = findCoupon(code) ?? null;
    this.coupon.set(coupon);
    this.couponMessage.set(
      coupon ? { text: `Áp dụng thành công mã ${coupon.code} (${coupon.label})`, ok: true } : { text: 'Mã giảm giá không hợp lệ hoặc đã hết hạn!', ok: false },
    );
  }

  protected async submit(): Promise<void> {
    const { fullname, phone, email, address, notes } = this.receiver();
    this.error.set('');
    if (!fullname.trim() || !phone.trim() || !address.trim()) {
      this.error.set('Vui lòng điền đầy đủ Họ tên, Số điện thoại và Địa chỉ nhận hàng!');
      return;
    }
    const lines = this.cart.selectedLines();
    if (!lines.length || this.saving()) return;

    const code = `BK-${Math.floor(100000 + Math.random() * 900000)}`;
    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.post<Order>('/api/orders', {
          id: code,
          CustomerID: this.account()?.CustomerID,
          fullname: fullname.trim(),
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          notes: notes.trim(),
          paymentMethod: this.method(),
          items: lines.map(({ id, title, price: unitPrice, qty, subtotal }) => ({ id, title, price: unitPrice, qty, subtotal })),
          subtotal: this.cart.selectedTotal(),
          couponCode: this.coupon()?.code ?? '',
          discount: this.discount(),
          total: this.total(),
        }),
      );
      this.placed.set({ code, method: this.method() });
      this.cart.remove(...lines.map((line) => line.id));
    } catch (error) {
      this.error.set(errorMessage(error, 'Không lưu được đơn hàng. Vui lòng kiểm tra máy chủ API rồi thử lại.'));
    } finally {
      this.saving.set(false);
    }
  }

  protected finish(): void {
    void this.router.navigateByUrl('/products');
  }
}
