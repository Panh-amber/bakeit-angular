import { Directive } from '@angular/core';
import { shortDate, vnd } from '../../core/format';
import { Order } from '../../core/models';
import { ListPage } from '../shared/list-page';
import { ORDER_TABS } from '../shared/ui';

/** Bốn tab đơn hàng cùng đọc và ghi một dataset Orders. */
@Directive()
export abstract class OrderPage extends ListPage<Order> {
  protected readonly dataset = 'Orders';
  protected readonly tabs = ORDER_TABS;
  protected readonly vnd = vnd;
  protected readonly shortDate = shortDate;

  protected idOf(row: Order): number {
    return row.OrderID;
  }

  /** Dữ liệu mẫu có hậu tố số sau tên khách ("Nguyễn An 012"). */
  protected receiver(row: Order): string {
    return row.ReceiverName.replace(/\s+\d{3}$/, '');
  }

  protected totalOf(row: Order): number {
    const items = row.OrderItems.reduce((sum, item) => sum + (Number(item.Subtotal) || 0), 0);
    return Math.max(0, items + (row.ShippingFee || 0) - (row.DiscountAmount || 0));
  }

  protected statusClass(status: string): string {
    if (['Cancelled', 'Failed', 'Rejected'].includes(status)) return 'out';
    return ['Processing', 'Pending', 'Packed', 'Shipping', 'Open'].includes(status) ? 'low' : 'in';
  }
}
