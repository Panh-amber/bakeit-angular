import { ViewportScroller } from '@angular/common';
import { Component, ElementRef, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AccountService } from '../../core/account.service';
import { CartService } from '../../core/cart.service';
import { ToastService } from '../../core/toast.service';

/** Header, footer và thông báo dùng chung cho mọi trang phía khách. */
@Component({
  selector: 'app-shop-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shop-layout.html',
  styleUrl: './shop-layout.css',
  host: { '(document:click)': 'closeMenu($event)' },
})
export class ShopLayout {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly accounts = inject(AccountService);
  protected readonly account = this.accounts.account;
  protected readonly cartCount = inject(CartService).count;
  protected readonly toast = inject(ToastService);
  protected readonly menuOpen = signal(false);
  protected readonly year = new Date().getFullYear();

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly sans = computed(() => {
    this.url();
    return Boolean(this.route.snapshot.firstChild?.data['sansHeader']);
  });
  protected readonly keyword = linkedSignal(() => this.router.parseUrl(this.url()).queryParams['keyword'] ?? '');
  protected readonly lastName = computed(() => this.account()?.FullName.trim().split(/\s+/).pop());

  constructor() {
    // Header dính trên đầu trang, nên khi nhảy tới #mục phải chừa chỗ cho nó
    inject(ViewportScroller).setOffset(() => [0, this.host.querySelector('.site-header')!.clientHeight + 16]);
  }

  /** Ở trang danh sách, gõ tới đâu lọc tới đó; ở trang khác, nhấn Enter để tìm. */
  protected search(value: string, submit: boolean): void {
    const keyword = value.trim();
    const onList = this.url().split(/[?#]/)[0] === '/products';
    if (onList) {
      void this.router.navigate(['/products'], { queryParams: { keyword: keyword || null, page: null }, queryParamsHandling: 'merge', replaceUrl: true });
    } else if (submit && keyword) {
      void this.router.navigate(['/products'], { queryParams: { keyword }, fragment: 'products-section' });
    }
  }

  protected closeMenu(event: Event): void {
    const menu = this.host.querySelector('.account-menu-wrapper');
    if (!menu?.contains(event.target as Node)) this.menuOpen.set(false);
  }

  protected logout(): void {
    this.menuOpen.set(false);
    this.accounts.logout();
    void this.router.navigateByUrl('/');
  }
}
