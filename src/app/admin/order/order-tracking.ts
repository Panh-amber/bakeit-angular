import { Component, computed, signal } from '@angular/core';
import { Order } from '../../core/models';
import { distinct } from '../admin-api';
import { LIST_UI, Stat } from '../shared/ui';
import { OrderPage } from './order-page';

@Component({
  selector: 'admin-order-tracking',
  imports: [...LIST_UI],
  template: `
    <admin-section heading="Order Management" crumb="Tracking" [stats]="stats()" [tabs]="tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" aria-label="Search tracking" placeholder="Search tracking..." />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <select class="product-select" [(ngModel)]="status" aria-label="Filter by delivery status">
          <option value="all">All delivery statuses</option>
          @for (item of statuses(); track item) { <option [value]="item">{{ item }}</option> }
        </select>
      </div>
      <div class="product-table-wrap">
        <table class="product-table">
          <thead>
            <tr>
              <th adminSort="OrderID" [list]="this">Order</th>
              <th adminSort="ShippingCarrier" [list]="this">Carrier</th>
              <th>Tracking Code</th><th>Packed</th><th>Sent</th><th>Received</th><th>Delivery</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (row of pageRows(); track row.OrderID) {
              <tr>
                <td><strong>#{{ row.OrderID }}</strong><p>{{ receiver(row) || 'No receiver' }}</p></td>
                <td>{{ row.ShippingCarrier || 'N/A' }}</td>
                <td>{{ row.TrackingCode || 'N/A' }}</td>
                <td>{{ shortDate(row.Fulfillment.PackedAt, true) }}</td>
                <td>{{ shortDate(row.Fulfillment.SentDate, true) }}</td>
                <td>{{ shortDate(row.Fulfillment.ReceivedDate, true) }}</td>
                <td><span class="product-status {{ statusClass(row.Fulfillment.DeliveryStatus) }}">{{ row.Fulfillment.DeliveryStatus }}</span></td>
                <td><div class="row-actions"><button type="button" aria-label="Edit tracking" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i></button></div></td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="8" noun="tracking records"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="orders" />

      @if (modal(); as m) {
        @let row = m.row;
        <admin-modal outside [heading]="'Edit Tracking #' + row.OrderID" (closed)="close()">
          <form class="product-form" (ngSubmit)="save(row)">
            <div class="two-columns">
              <div class="form-row"><label for="carrier">Carrier</label><input id="carrier" name="carrier" [(ngModel)]="row.ShippingCarrier" /></div>
              <div class="form-row"><label for="tracking">Tracking code</label><input id="tracking" name="tracking" [(ngModel)]="row.TrackingCode" /></div>
            </div>
            <div class="two-columns">
              <div class="form-row"><label for="delivery">Delivery status</label><select id="delivery" name="delivery" [(ngModel)]="row.Fulfillment.DeliveryStatus"><option>Pending</option><option>Packed</option><option>Shipping</option><option>Delivered</option><option>Cancelled</option></select></div>
              <div class="form-row"><label for="sent">Sent date</label><input id="sent" name="sent" type="datetime-local" [ngModel]="row.Fulfillment.SentDate?.slice(0, 16)" (ngModelChange)="row.Fulfillment.SentDate = $event || null" /></div>
            </div>
            <div class="form-row"><label for="received">Received date</label><input id="received" name="received" type="datetime-local" [ngModel]="row.Fulfillment.ReceivedDate?.slice(0, 16)" (ngModelChange)="row.Fulfillment.ReceivedDate = $event || null" /></div>
            <div class="product-form-actions">
              <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
              <button type="submit" class="primary-btn">Save Changes</button>
            </div>
          </form>
        </admin-modal>
      }
    </admin-section>
  `,
})
export class OrderTrackingPage extends OrderPage {
  protected readonly status = signal('all');
  protected readonly statuses = computed(() => distinct(this.rows(), (row) => row.Fulfillment.DeliveryStatus));

  protected readonly stats = computed<Stat[]>(() => {
    const count = (status: string) => this.rows().filter((row) => row.Fulfillment.DeliveryStatus === status).length;
    return [
      { label: 'Tracked Orders', value: this.rows().filter((row) => row.TrackingCode).length, note: 'Orders with tracking code', icon: 'fa-solid fa-truck-fast' },
      { label: 'Packed', value: count('Packed'), note: 'Waiting for pickup', icon: 'fa-solid fa-box', color: 'gold' },
      { label: 'Shipping', value: count('Shipping'), note: 'In delivery flow', icon: 'fa-solid fa-route', color: 'brown' },
      { label: 'Delivered', value: count('Delivered'), note: 'Received by customer', icon: 'fa-solid fa-circle-check' },
    ];
  });

  protected matches(row: Order, query: string): boolean {
    return (
      (this.status() === 'all' || row.Fulfillment.DeliveryStatus === this.status()) &&
      this.contains(query, row.OrderID, row.ReceiverName, row.ReceiverPhone, row.ShippingCarrier, row.TrackingCode)
    );
  }

  protected save(row: Order): void {
    void this.persist({ ...row, ShippingCarrier: row.ShippingCarrier?.trim() || null, TrackingCode: row.TrackingCode?.trim() || null });
  }
}
