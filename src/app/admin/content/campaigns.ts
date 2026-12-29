import { Component } from '@angular/core';
import { ListPage } from '../shared/list-page';
import { CONTENT_UI } from './content-ui';

interface Campaign {
  PromotionID: number;
  PromotionName: string;
  DiscountType: string;
  DiscountValue: number;
  StartDate: string;
  EndDate: string;
  PromotionCode: string;
  PromotionStatus: string;
}

@Component({
  selector: 'admin-campaigns',
  imports: [...CONTENT_UI],
  template: `
    <content-topbar [(search)]="search" />
    <section class="page-header">
      <div><h1>Notifications & Campaigns</h1><p>Manage customer notifications, discounts, and campaign messages.</p></div>
      <button type="button" class="primary-btn" (click)="add()"><i class="fa-solid fa-plus"></i>Add Campaign</button>
    </section>
    <section class="content-card team-card">
      <div class="team-header"><div><h2>Notifications & Campaigns</h2><p>Add, edit, preview and delete customer campaigns.</p></div></div>
      <table class="team-table">
        <thead><tr><th>Campaign</th><th>Type</th><th>Discount</th><th>Schedule</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          @for (row of pageRows(); track row.PromotionID) {
            <tr class="clickable-row" (click)="open('view', row)">
              <td><strong>{{ row.PromotionName }}</strong><p class="table-subtext">Code: {{ row.PromotionCode || 'No code' }}</p></td>
              <td>{{ row.DiscountType }}</td>
              <td>{{ discount(row) }}</td>
              <td>{{ row.StartDate || '-' }} → {{ row.EndDate || '-' }}</td>
              <td><content-status [status]="row.PromotionStatus" /></td>
              <td>
                <div class="action-group" (click)="$event.stopPropagation()">
                  <button type="button" class="icon-action-btn" title="View" (click)="open('view', row)"><i class="fa-regular fa-eye"></i><span>View</span></button>
                  <button type="button" class="icon-action-btn" title="Edit" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i><span>Edit</span></button>
                  <button type="button" class="icon-action-btn danger-action" title="Delete" (click)="remove(row)"><i class="fa-regular fa-trash-can"></i><span>Delete</span></button>
                </div>
              </td>
            </tr>
          } @empty { <tr class="placeholder-row" adminEmpty [state]="state()" [span]="6" noun="campaigns"></tr> }
        </tbody>
      </table>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="campaigns" />
    </section>

    @if (modal(); as m) {
      @let row = m.row;
      @if (m.mode === 'view') {
        <content-modal heading="Campaign Details" (closed)="close()">
          <div class="campaign-detail-card">
            <div class="campaign-code">{{ row.PromotionCode || 'NO CODE' }}</div>
            <h3>{{ row.PromotionName }}</h3>
            <p>Discount: <strong>{{ discount(row) }}</strong></p>
            <p>Schedule: <strong>{{ row.StartDate || '-' }}</strong> to <strong>{{ row.EndDate || '-' }}</strong></p>
            <p>Status: <content-status [status]="row.PromotionStatus" /></p>
          </div>
          <ng-container footer>
            <button type="button" class="secondary-btn" (click)="close()">Close</button>
            <button type="button" class="primary-btn" (click)="open('edit', row)">Edit Campaign</button>
          </ng-container>
        </content-modal>
      } @else {
        <content-modal [heading]="m.mode === 'add' ? 'Add Campaign' : 'Edit Campaign'" (closed)="close()">
          <form id="campaignForm" class="content-form" #form="ngForm" (ngSubmit)="form.valid && save(row, m.mode)">
            <div class="form-row"><label for="name">Campaign name</label><input id="name" name="name" [(ngModel)]="row.PromotionName" required placeholder="Example: Summer Sale" /></div>
            <div class="two-columns">
              <div class="form-row"><label for="type">Discount type</label><select id="type" name="type" [(ngModel)]="row.DiscountType"><option>Percentage</option><option>Fixed</option></select></div>
              <div class="form-row"><label for="value">Discount value</label><input id="value" name="value" type="number" min="0" [(ngModel)]="row.DiscountValue" required placeholder="20 or 50000" /></div>
            </div>
            <div class="two-columns">
              <div class="form-row"><label for="code">Promotion code</label><input id="code" name="code" [(ngModel)]="row.PromotionCode" placeholder="SUMMER20" /></div>
              <div class="form-row"><label for="status">Status</label><select id="status" name="status" [(ngModel)]="row.PromotionStatus"><option>Active</option><option>Draft</option><option>Expired</option><option>Hidden</option></select></div>
            </div>
            <div class="two-columns">
              <div class="form-row"><label for="start">Start date</label><input id="start" name="start" type="date" [(ngModel)]="row.StartDate" required /></div>
              <div class="form-row"><label for="end">End date</label><input id="end" name="end" type="date" [(ngModel)]="row.EndDate" required /></div>
            </div>
          </form>
          <ng-container footer>
            <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
            <button type="submit" class="primary-btn" form="campaignForm">{{ m.mode === 'add' ? 'Add Campaign' : 'Save Campaign' }}</button>
          </ng-container>
        </content-modal>
      }
    }
  `,
})
export class CampaignsPage extends ListPage<Campaign> {
  protected readonly dataset = 'Promotion';

  protected idOf(row: Campaign): number {
    return row.PromotionID;
  }

  protected discount(row: Campaign): string {
    return row.DiscountType === 'Percentage' ? `${row.DiscountValue}%` : `${Number(row.DiscountValue || 0).toLocaleString('vi-VN')} VND`;
  }

  protected matches(row: Campaign, query: string): boolean {
    return this.contains(query, row.PromotionName, row.DiscountType, row.PromotionCode, row.PromotionStatus);
  }

  protected add(): void {
    this.open('add', { PromotionID: this.nextId(), PromotionName: '', DiscountType: 'Percentage', DiscountValue: 0, StartDate: '', EndDate: '', PromotionCode: '', PromotionStatus: 'Active' });
  }

  protected async save(row: Campaign, mode: string): Promise<void> {
    if (row.EndDate < row.StartDate) {
      this.toast.show('End date must be after start date.');
      return;
    }
    const saved = await this.persist({ ...row, PromotionName: row.PromotionName.trim(), PromotionCode: row.PromotionCode.trim().toUpperCase() });
    if (saved) this.toast.show(mode === 'add' ? 'Campaign added successfully.' : 'Campaign updated successfully.');
  }

  protected async remove(row: Campaign): Promise<void> {
    if (await this.removeRow(row, 'Delete this item?')) this.toast.show('Item deleted.');
  }
}
