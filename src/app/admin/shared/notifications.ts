import { Component, Injectable, computed, inject, signal } from '@angular/core';
import { Order } from '../../core/models';
import { AdminApi } from '../admin-api';

export interface InventoryRow {
  InventoryID: number;
  ProductID: number;
  Quantity: number;
  LowStockLevel: number;
  UpdatedAt: string;
  Batches: { BatchID: number; BatchCode: string; Quantity: number; Manufacturer: string; ExpiryDate: string; ReceivedDate: string; BatchStatus: string }[];
}

/** Số liệu cảnh báo dùng chung cho chuông thông báo ở mọi trang. */
@Injectable({ providedIn: 'root' })
export class AlertService {
  private readonly api = inject(AdminApi);
  private loaded = false;
  readonly lowStock = signal(0);
  readonly processing = signal(0);
  readonly openReturns = signal(0);
  readonly total = computed(() => this.lowStock() + this.processing() + this.openReturns());

  async load(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const [inventory, orders] = await Promise.all([this.api.list<InventoryRow>('Inventory'), this.api.list<Order>('Orders')]);
      this.lowStock.set(inventory.filter((item) => item.Quantity <= item.LowStockLevel).length);
      this.processing.set(orders.filter((order) => order.OrderStatus === 'Processing').length);
      this.openReturns.set(orders.filter((order) => order.ReturnRequest?.RequestStatus === 'Open').length);
    } catch {
      this.loaded = false;
    }
  }
}

@Component({
  selector: 'admin-notification',
  host: { style: 'display: contents', '(document:click)': 'open.set(false)' },
  template: `
    <div class="notification" (click)="$event.stopPropagation(); open.set(!open())">
      <i class="fa-regular fa-bell"></i>
      <span class="notification-badge">{{ alerts.total() > 99 ? '99+' : alerts.total() }}</span>
      <div class="notification-panel" [class.show]="open()" (click)="$event.stopPropagation()">
        <div class="notification-header"><h3>Notifications</h3></div>
        <div class="notification-list">
          <div class="notification-item"><div class="notification-avatar">!</div><div><h4>{{ alerts.lowStock() }} products below stock threshold</h4><p>Inventory</p></div></div>
          <div class="notification-item"><div class="notification-avatar">+</div><div><h4>{{ alerts.processing() }} orders need processing</h4><p>Orders</p></div></div>
          <div class="notification-item"><div class="notification-avatar">↩</div><div><h4>{{ alerts.openReturns() }} open return requests</h4><p>Returns & Refunds</p></div></div>
        </div>
      </div>
    </div>
  `,
})
export class AdminNotification {
  protected readonly alerts = inject(AlertService);
  protected readonly open = signal(false);

  constructor() {
    void this.alerts.load();
  }
}
