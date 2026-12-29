import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AdminSession } from './admin-session';
import { SettingsService } from './settings.service';

interface NavItem {
  label: string;
  icon: string;
  link: string;
}

@Component({
  selector: 'admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  host: { '(document:click)': 'menuOpen.set(false)' },
  template: `
    <div class="admin-dashboard" [class.product-management-page]="tablePage()">
      <aside class="sidebar">
        <div>
          <a class="logo" routerLink="/admin/dashboard"><img src="/admin/images/logo.jpg" alt="BakeIt" /></a>
          <nav class="nav-menu">
            @for (group of nav; track group.title) {
              @if (group.title) { <div class="nav-section-title">{{ group.title }}</div> }
              @for (item of group.items; track item.link) {
                <a class="nav-item" [routerLink]="item.link" routerLinkActive="active"><i class="{{ item.icon }} nav-icon"></i>{{ item.label }}</a>
              }
            }
          </nav>
        </div>
        @if (settings.profile(); as profile) {
          <div class="sidebar-profile" (click)="openProfile()">
            <img [src]="profile.avatar" alt="" />
            <div class="profile-info">
              <div class="profile-name">{{ profile.name }}</div>
              <div class="profile-role">{{ profile.role }}</div>
            </div>
            <i class="fa-solid fa-chevron-down" (click)="$event.stopPropagation(); menuOpen.set(!menuOpen())"></i>
            <div class="profile-menu" [class.show-profile-menu]="menuOpen()" (click)="$event.stopPropagation()">
              <button type="button" class="profile-menu-item" (click)="logout()"><i class="fa-solid fa-power-off"></i> Log out</button>
            </div>
          </div>
        }
      </aside>
      <main class="main-content" [class.product-main]="tablePage()"><router-outlet /></main>
    </div>
  `,
})
export class AdminLayout {
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly session = inject(AdminSession);
  protected readonly settings = inject(SettingsService);
  protected readonly menuOpen = signal(false);

  /** Trang dạng bảng quản lý dùng bố cục riêng, trang nội dung và cài đặt thì không. */
  protected readonly tablePage = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => /^\/admin\/(dashboard|products|orders|customers|administrators)/.test(this.router.url)),
    ),
    { requireSync: true },
  );

  protected readonly nav: { title: string; items: NavItem[] }[] = [
    {
      title: '',
      items: [
        { label: 'Dashboard', icon: 'fa-solid fa-house', link: '/admin/dashboard' },
        { label: 'Product Management', icon: 'fa-solid fa-cube', link: '/admin/products' },
        { label: 'Order Management', icon: 'fa-solid fa-cart-shopping', link: '/admin/orders' },
        { label: 'Customer Management', icon: 'fa-regular fa-user', link: '/admin/customers' },
      ],
    },
    {
      title: 'Content & Engagement',
      items: [
        { label: 'Blog Management', icon: 'fa-regular fa-file-lines', link: '/admin/blog' },
        { label: 'Banner Management', icon: 'fa-regular fa-image', link: '/admin/banners' },
        { label: 'Notifications & Campaigns', icon: 'fa-regular fa-bell', link: '/admin/campaigns' },
        { label: 'Product Reviews', icon: 'fa-regular fa-star', link: '/admin/reviews' },
        { label: 'Community Q&A', icon: 'fa-regular fa-comments', link: '/admin/community' },
      ],
    },
    {
      title: 'System Settings',
      items: [
        { label: 'System Settings', icon: 'fa-solid fa-gear', link: '/admin/settings' },
        { label: 'Administrator', icon: 'fa-solid fa-user-shield', link: '/admin/administrators' },
      ],
    },
  ];

  constructor() {
    this.settings.load().catch(() => undefined);
  }

  protected openProfile(): void {
    void this.router.navigateByUrl('/admin/profile');
  }

  protected logout(): void {
    this.http.post('/api/logout', {}).subscribe({ error: () => undefined });
    this.session.logout();
  }
}
