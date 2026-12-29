import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AccountService, errorMessage } from '../../core/account.service';
import { price } from '../../core/format';
import { Order } from '../../core/models';
import { ToastService } from '../../core/toast.service';

type TabName = 'profile' | 'orders' | 'security';
type ModalName = 'password' | '2fa' | 'devices' | 'cancel';

@Component({ selector: 'app-account', imports: [FormsModule], templateUrl: './account.html', styleUrl: './account.css' })
export class AccountPage {
  /** ?tab=orders mở thẳng tab đơn hàng. */
  readonly tab = input<string>();
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly accounts = inject(AccountService);
  private readonly toast = inject(ToastService);
  protected readonly account = this.accounts.account;
  protected readonly price = price;

  protected readonly tabs: { name: TabName; label: string; icon: string }[] = [
    { name: 'profile', label: 'Thông tin cá nhân', icon: 'fa-user' },
    { name: 'orders', label: 'Đơn hàng của tôi', icon: 'fa-clock-rotate-left' },
    { name: 'security', label: 'Cài đặt bảo mật', icon: 'fa-shield-halved' },
  ];
  /** Khách vãng lai chỉ dùng được phần tra cứu đơn hàng. */
  protected readonly visibleTabs = computed(() => (this.account() ? this.tabs : this.tabs.filter((tab) => tab.name === 'orders')));
  protected readonly current = computed<TabName>(() => this.visibleTabs().find((tab) => tab.name === this.tab())?.name ?? this.visibleTabs()[0].name);

  protected readonly username = computed(() => {
    const account = this.account();
    return account ? `@${account.Email.split('@')[0]}` : 'Khách vãng lai';
  });
  protected readonly maskedPhone = computed(() => {
    const phone = this.account()?.Phone;
    return phone ? `${phone.slice(0, 6)}***${phone.slice(-2)}` : '•••';
  });
  protected readonly profile = linkedSignal(() => ({ FullName: this.account()?.FullName ?? '', Phone: this.account()?.Phone ?? '', Address: this.account()?.Address ?? '' }));

  protected readonly orders = signal<Order[]>([]);
  protected readonly orderMessage = signal('');
  protected readonly lookup = signal({ code: '', contact: '' });

  protected readonly modal = signal<ModalName | null>(null);
  protected readonly modalError = signal('');
  protected readonly password = signal({ current: '', next: '' });
  protected readonly twoFactor = signal(true);
  private readonly cancelling = signal<Order | null>(null);
  protected readonly reason = signal('');
  protected readonly reasons = [
    'Tôi đổi ý, không muốn mua nữa',
    'Đặt nhầm sản phẩm hoặc số lượng',
    'Muốn thay đổi địa chỉ hoặc thông tin nhận hàng',
    'Thời gian giao hàng không phù hợp',
    'Tìm thấy lựa chọn khác phù hợp hơn',
  ];

  protected readonly input = 'w-full border border-stone-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#82aac4]';
  protected readonly readonlyInput = 'w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-500 focus:outline-none';

  constructor() {
    const token = computed(() => this.account()?.token);
    effect(() => {
      if (token()) void this.loadOrders();
      else {
        this.orders.set([]);
        this.orderMessage.set('Nhập thông tin bên trên để tra cứu đơn hàng của bạn.');
      }
    });
  }

  private async loadOrders(): Promise<void> {
    this.orderMessage.set('Đang tải lịch sử đơn hàng...');
    try {
      const orders = await firstValueFrom(this.http.get<Order[]>('/api/orders/mine'));
      this.orders.set(orders.sort((a, b) => b.OrderDate.localeCompare(a.OrderDate)));
      this.orderMessage.set('Bạn chưa có đơn hàng nào. Hãy ghé Trang chủ để mua sắm nhé!');
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        // Máy chủ khởi động lại thì phiên cũ hết hiệu lực
        this.accounts.clear();
        this.toast.show('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
        await this.router.navigateByUrl('/login');
      } else this.orderMessage.set(errorMessage(error));
    }
  }

  protected show(tab: TabName): void {
    void this.router.navigate(['/account'], { queryParams: { tab }, replaceUrl: true });
  }

  protected saveProfile(): void {
    const { FullName, Phone, Address } = this.profile();
    if (!FullName.trim()) return;
    this.accounts.updateProfile({ FullName: FullName.trim(), Phone: Phone.trim(), Address: Address.trim() });
    this.toast.show('🎉 Đã cập nhật thông tin thành công!');
  }

  protected async findOrder(): Promise<void> {
    const { code, contact } = this.lookup();
    this.orders.set([]);
    if (!code.trim() || !contact.trim()) {
      this.orderMessage.set('Vui lòng nhập mã đơn hàng và SĐT hoặc email đã đặt hàng.');
      return;
    }
    this.orderMessage.set('Đang tra cứu...');
    try {
      this.orders.set([await firstValueFrom(this.http.post<Order>('/api/orders/lookup', { code: code.trim().toUpperCase(), contact: contact.trim() }))]);
    } catch (error) {
      const missing = error instanceof HttpErrorResponse && error.status === 404;
      this.orderMessage.set(missing ? 'Không tìm thấy đơn hàng khớp với thông tin bạn nhập.' : errorMessage(error));
    }
  }

  protected codeOf(order: Order): string {
    return order.PublicOrderCode || `#${order.OrderID}`;
  }

  protected time(order: Order): string {
    return new Date(order.OrderDate).toLocaleString('vi-VN');
  }

  protected statusOf(order: Order): { text: string; css: string } {
    if (order.OrderStatus === 'Cancelled') return { text: 'Đã hủy', css: 'bg-red-100 text-red-700' };
    if (order.OrderStatus === 'Completed') return { text: 'Hoàn thành', css: 'bg-emerald-100 text-emerald-700' };
    if (order.Fulfillment.DeliveryStatus === 'Shipping') return { text: 'Đang giao', css: 'bg-sky-100 text-sky-700' };
    if (order.Payment.PaymentStatus === 'Paid') return { text: 'Đã thanh toán online', css: 'bg-emerald-100 text-emerald-700' };
    return { text: order.Payment.PaymentMethod === 'COD' ? 'Chờ giao hàng (COD)' : 'Đang xử lý', css: 'bg-amber-100 text-amber-700' };
  }

  protected canCancel(order: Order): boolean {
    return order.OrderStatus === 'Processing' && !['Shipping', 'Delivered'].includes(order.Fulfillment.DeliveryStatus);
  }

  protected openModal(name: ModalName): void {
    this.modalError.set('');
    this.password.set({ current: '', next: '' });
    this.modal.set(name);
  }

  /** Bấm ra ngoài hộp thoại thì đóng. */
  protected backdrop(event: Event): void {
    if (event.target === event.currentTarget) this.modal.set(null);
  }

  protected askCancel(order: Order): void {
    this.cancelling.set(order);
    this.reason.set('');
    this.openModal('cancel');
  }

  protected async confirmCancel(): Promise<void> {
    const order = this.cancelling();
    if (!order) return;
    if (!this.reason()) {
      this.modalError.set('Vui lòng chọn lý do hủy đơn.');
      return;
    }
    try {
      const updated = await firstValueFrom(this.http.patch<Order>(`/api/orders/${order.OrderID}/cancel`, { reason: this.reason(), contact: this.lookup().contact.trim() }));
      this.orders.update((orders) => orders.map((item) => (item.OrderID === updated.OrderID ? updated : item)));
      this.modal.set(null);
      this.toast.show(`Đã hủy đơn ${this.codeOf(updated)}.`);
    } catch (error) {
      this.modalError.set(errorMessage(error));
    }
  }

  protected async changePassword(): Promise<void> {
    const account = this.account();
    const { current, next } = this.password();
    if (!account) return;
    if (next.trim().length < 6) {
      this.modalError.set('❌ Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }
    try {
      await this.accounts.changePassword(account.Email, next.trim(), current);
      this.modal.set(null);
      this.toast.show('🔒 Cập nhật mật khẩu thành công!');
    } catch (error) {
      this.modalError.set(`❌ ${errorMessage(error)}`);
    }
  }

  protected toggle2fa(): void {
    this.twoFactor.update((on) => !on);
    this.modal.set(null);
    this.toast.show(this.twoFactor() ? 'Đã bật xác thực 2FA.' : 'Đã tắt xác thực 2FA.');
  }

  protected logout(): void {
    this.accounts.logout();
    this.toast.show('Đã đăng xuất tài khoản!');
    void this.router.navigateByUrl('/products');
  }
}
