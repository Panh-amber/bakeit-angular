import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { plain, shortDate, vnd } from '../../core/format';
import { Order, Product } from '../../core/models';
import { AdminApi } from '../admin-api';
import { Customer } from '../customer/customers';
import { avatarFor } from '../settings.service';
import { AdminNotification, InventoryRow } from '../shared/notifications';

interface MonthStat {
  key: string;
  sales: number;
  orders: number;
}

const COLORS: Record<string, string> = { Completed: '#4c86b3', Processing: '#d9aa58', Cancelled: '#ef4d6d', Pending: '#82aac4' };
const CHART = { width: 920, height: 320, top: 26, right: 26, bottom: 46, left: 62, gap: 22 };

const monthKey = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};
const monthLabel = (key: string) => new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(`${key}-01T00:00:00`));

@Component({ selector: 'admin-dashboard-page', imports: [FormsModule, RouterLink, AdminNotification], templateUrl: './dashboard.html' })
export class DashboardPage {
  private readonly api = inject(AdminApi);
  private readonly orders = signal<Order[]>([]);
  private readonly inventory = signal<InventoryRow[]>([]);
  private readonly products = signal<Product[]>([]);
  private readonly batches = signal<{ ExpiryDate: string }[]>([]);
  protected readonly customers = signal<Customer[]>([]);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly search = signal('');
  protected readonly mode = signal<'monthly' | 'status'>('monthly');

  protected readonly vnd = vnd;
  protected readonly shortDate = shortDate;
  protected readonly avatarFor = avatarFor;
  protected readonly chartSize = CHART;
  protected readonly number = (value: number) => new Intl.NumberFormat('en-US').format(value);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const [orders, inventory, products, batches, customers] = await Promise.all([
        this.api.list<Order>('Orders'),
        this.api.list<InventoryRow>('Inventory'),
        this.api.list<Product>('Products'),
        this.api.list<{ ExpiryDate: string }>('ProductBatch'),
        this.api.list<Customer>('Customers'),
      ]);
      this.orders.set(orders);
      this.inventory.set(inventory);
      this.products.set(products);
      this.batches.set(batches);
      this.customers.set(customers);
      this.state.set('ready');
    } catch {
      this.state.set('error');
    }
  }

  protected totalOf(order: Order): number {
    return order.Payment.PaymentAmount || order.OrderItems.reduce((sum, item) => sum + item.Subtotal, 0) + (order.ShippingFee || 0);
  }

  protected receiver(order: Order): string {
    return order.ReceiverName.replace(/\s+\d{3}$/, '');
  }

  protected statusClass(status: string): string {
    if (['Cancelled', 'Failed', 'Rejected'].includes(status)) return 'out';
    return ['Pending', 'Processing', 'Packed'].includes(status) ? 'low' : 'in';
  }

  private readonly months = computed<MonthStat[]>(() => {
    const map = new Map<string, MonthStat>();
    for (const order of this.orders()) {
      const key = monthKey(order.OrderDate);
      if (!key) continue;
      const stat = map.get(key) ?? { key, sales: 0, orders: 0 };
      stat.sales += this.totalOf(order);
      stat.orders += 1;
      map.set(key, stat);
    }
    return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
  });

  protected readonly kpis = computed(() => {
    const months = this.months();
    const latest = months.at(-1);
    const previousKey = latest ? monthKey(new Date(Number(latest.key.slice(0, 4)), Number(latest.key.slice(5)) - 2, 1).toISOString()) : '';
    const previous = months.find((month) => month.key === previousKey);
    const aov = (month?: MonthStat) => (month?.orders ? month.sales / month.orders : 0);
    const total = months.reduce((sum, month) => sum + month.sales, 0);
    const count = this.orders().length;
    return [
      { label: 'Total Sales', value: vnd(total, true), icon: 'fa-sack-dollar', color: 'gold', ...this.delta(latest?.sales ?? 0, previous?.sales ?? 0) },
      { label: 'Orders', value: this.number(count), icon: 'fa-cart-shopping', color: 'blue', ...this.delta(latest?.orders ?? 0, previous?.orders ?? 0) },
      { label: 'Average Order Value', value: vnd(count ? total / count : 0), icon: 'fa-receipt', color: 'green', ...this.delta(aov(latest), aov(previous)) },
      { label: 'Low Stock Items', value: this.number(this.stock().low), icon: 'fa-boxes-stacked', color: 'brown', delta: '', good: true, note: `${this.stock().low} below threshold` },
    ];
  });

  private delta(current: number, previous: number): { delta: string; good: boolean; note: string } {
    if (!previous) return { delta: '', good: true, note: 'Baseline month' };
    const value = ((current - previous) / previous) * 100;
    return { delta: `${value >= 0 ? '↗' : '↘'} ${Math.abs(value).toFixed(1)}%`, good: value >= 0, note: 'vs previous month' };
  }

  protected readonly chart = computed(() => {
    const months = this.months().slice(-12);
    const max = Math.max(1, ...months.map((month) => month.sales));
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    // Ít tháng dữ liệu thì cột không phình ra hết chiều ngang
    const slot = plotWidth / Math.max(months.length, 1);
    const barWidth = Math.min(110, Math.max(24, slot - CHART.gap));
    const bars = months.map((month, index) => {
      const height = (month.sales / max) * plotHeight;
      const x = CHART.left + index * slot + (slot - barWidth) / 2;
      return { key: month.key, label: monthLabel(month.key), title: `${monthLabel(month.key)}: ${vnd(month.sales)}`, x, y: CHART.top + plotHeight - height, height, center: x + barWidth / 2 };
    });
    const grid = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({ y: CHART.top + plotHeight * (1 - ratio), label: vnd(max * ratio, true).replace('₫', '') }));
    return { bars, barWidth, grid, line: bars.map((bar) => `${bar.center},${bar.y}`).join(' ') };
  });

  protected readonly statusCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const order of this.orders()) counts.set(order.OrderStatus, (counts.get(order.OrderStatus) ?? 0) + 1);
    const total = this.orders().length || 1;
    const max = Math.max(1, ...counts.values());
    return [...counts]
      .sort((a, b) => b[1] - a[1])
      .map(([status, count]) => ({ status, count, color: COLORS[status] ?? '#19c37d', percent: Math.round((count / total) * 100), share: (count / total) * 100, width: Math.round((count / max) * 100) }));
  });

  protected readonly donut = computed(() => {
    let start = 0;
    const segments = this.statusCounts().map((item) => `${item.color} ${start}% ${(start += item.share)}%`);
    return segments.length ? `conic-gradient(${segments.join(', ')})` : '#eee';
  });

  protected readonly summary = computed(() => {
    if (this.mode() === 'status') {
      const top = this.statusCounts()[0];
      return { range: 'Order status distribution', bestTitle: 'Most common status', best: top ? `${top.status} · ${top.count} orders` : 'N/A', trendTitle: 'Fulfillment view', trend: 'Processing, completed, and cancelled orders' };
    }
    const months = this.months().slice(-12);
    const best = months.reduce<MonthStat | undefined>((top, month) => (month.sales > (top?.sales ?? -1) ? month : top), undefined);
    const first = months[0]?.sales ?? 0;
    const growth = first ? ((months.at(-1)!.sales - first) / first) * 100 : 0;
    return {
      range: `Monthly sales from ${months.length} active periods`,
      bestTitle: `Best month: ${best ? monthLabel(best.key) : 'N/A'}`,
      best: vnd(best?.sales),
      trendTitle: 'Growth trend',
      trend: `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}% across visible months`,
    };
  });

  /** 7 đơn mới nhất, lọc theo ô tìm kiếm. */
  protected readonly recent = computed(() => {
    const query = plain(this.search().trim());
    return this.orders()
      .filter((order) => !query || [order.OrderID, order.ReceiverName, order.OrderStatus, order.Payment.PaymentStatus, ...order.OrderItems.map((item) => item.ProductName)].some((value) => plain(value).includes(query)))
      .sort((a, b) => b.OrderDate.localeCompare(a.OrderDate))
      .slice(0, 7);
  });

  protected readonly insights = computed(() => {
    const revenue = new Map<number, { total: number; count: number }>();
    for (const order of this.orders()) {
      if (!order.CustomerID) continue;
      const item = revenue.get(order.CustomerID) ?? { total: 0, count: 0 };
      item.total += this.totalOf(order);
      item.count += 1;
      revenue.set(order.CustomerID, item);
    }
    const latest = this.months().at(-1)?.key;
    return {
      fresh: this.customers().filter((customer) => monthKey(customer.CreatedAt) === latest).length,
      vip: this.customers().filter((customer) => customer.LoyaltyPoint >= 1000).length,
      top: this.customers()
        .map((customer) => ({ customer, ...(revenue.get(customer.CustomerID) ?? { total: 0, count: 0 }) }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 4),
    };
  });

  protected readonly stock = computed(() => {
    const rows = this.inventory();
    const low = rows.filter((item) => item.Quantity <= item.LowStockLevel).length;
    const names = new Map(this.products().map((product) => [product.id, product.title]));
    const expiring = this.batches().filter((batch) => {
      const days = (new Date(batch.ExpiryDate).getTime() - Date.now()) / 86_400_000;
      return days >= 0 && days <= 30;
    }).length;
    return {
      low,
      out: rows.filter((item) => item.Quantity <= 0).length,
      expiring,
      healthy: rows.length ? Math.round(((rows.length - low) / rows.length) * 100) : 0,
      alerts: [...rows]
        .sort((a, b) => a.Quantity - a.LowStockLevel - (b.Quantity - b.LowStockLevel))
        .slice(0, 5)
        .map((item) => ({ id: item.InventoryID, name: names.get(item.ProductID) ?? `Product #${item.ProductID}`, quantity: item.Quantity, threshold: item.LowStockLevel, percent: Math.min(100, Math.round((item.Quantity / (item.LowStockLevel || 1)) * 100)) })),
    };
  });
}
