import { Component } from '@angular/core';
import { nowString } from '../../core/format';
import { downloadCsv } from '../admin-api';
import { ListPage } from '../shared/list-page';
import { CONTENT_UI } from './content-ui';

interface Review {
  FeedbackID: number;
  CustomerID: number;
  CustomerName?: string;
  ProductID: number;
  ProductName?: string;
  Rating: number;
  Comment: string;
  CreatedAt: string;
  FeedbackStatus: string;
  FeedbackType: string;
  ApprovedBy: number | null;
  ApprovedAt: string | null;
}

@Component({
  selector: 'admin-reviews',
  imports: [...CONTENT_UI],
  template: `
    <content-topbar [(search)]="search" />
    <section class="page-header">
      <div><h1>Product Reviews</h1><p>Moderate customer reviews and staff replies.</p></div>
      <button type="button" class="primary-btn" (click)="exportCsv()"><i class="fa-solid fa-file-export"></i>Export Reviews</button>
    </section>
    <section class="content-card team-card">
      <div class="team-header"><div><h2>Product Reviews</h2><p>Review customer feedback, approve/reject comments and export data.</p></div></div>
      <table class="team-table">
        <thead><tr><th>Customer</th><th>Product</th><th>Rating</th><th>Comment</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          @for (row of pageRows(); track row.FeedbackID) {
            <tr class="clickable-row" (click)="open('view', row)">
              <td><strong>{{ customer(row) }}</strong><p class="table-subtext">{{ row.CreatedAt || '-' }}</p></td>
              <td>{{ product(row) }}</td>
              <td><content-stars [rating]="row.Rating" /></td>
              <td>{{ row.Comment.slice(0, 80) }}{{ row.Comment.length > 80 ? '...' : '' }}</td>
              <td><content-status [status]="row.FeedbackStatus" /></td>
              <td>
                <div class="action-group" (click)="$event.stopPropagation()">
                  <button type="button" class="icon-action-btn" title="View" (click)="open('view', row)"><i class="fa-regular fa-eye"></i><span>View</span></button>
                  <button type="button" class="icon-action-btn" title="Approve" (click)="update(row, 'Approved')"><i class="fa-regular fa-circle-check"></i><span>Approve</span></button>
                  <button type="button" class="icon-action-btn" title="Reject" (click)="update(row, 'Rejected')"><i class="fa-regular fa-circle-xmark"></i><span>Reject</span></button>
                  <button type="button" class="icon-action-btn danger-action" title="Delete" (click)="remove(row)"><i class="fa-regular fa-trash-can"></i><span>Delete</span></button>
                </div>
              </td>
            </tr>
          } @empty { <tr class="placeholder-row" adminEmpty [state]="state()" [span]="6" noun="reviews"></tr> }
        </tbody>
      </table>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="reviews" />
    </section>

    @if (modal(); as m) {
      @let row = m.row;
      <content-modal heading="Review Details" (closed)="close()">
        <div class="review-detail">
          <div class="review-score"><content-stars [rating]="row.Rating" /><strong>{{ row.Rating }}/5</strong></div>
          <p><strong>Customer:</strong> {{ customer(row) }}</p>
          <p><strong>Product:</strong> {{ product(row) }}</p>
          <p><strong>Type:</strong> {{ row.FeedbackType || 'Product' }}</p>
          <p><strong>Status:</strong> <content-status [status]="row.FeedbackStatus" /></p>
          <p><strong>Created at:</strong> {{ row.CreatedAt || '-' }}</p>
          <div class="detail-copy quote-copy">{{ row.Comment || 'No comment.' }}</div>
        </div>
        <ng-container footer>
          <button type="button" class="secondary-btn" (click)="close()">Close</button>
          <button type="button" class="primary-btn" (click)="update(row, 'Approved')">Approve</button>
        </ng-container>
      </content-modal>
    }
  `,
})
export class ReviewsPage extends ListPage<Review> {
  protected readonly dataset = 'Feedback';

  protected idOf(row: Review): number {
    return row.FeedbackID;
  }

  protected customer(row: Review): string {
    return row.CustomerName || `Customer #${row.CustomerID}`;
  }

  protected product(row: Review): string {
    return row.ProductName || `Product #${row.ProductID}`;
  }

  protected matches(row: Review, query: string): boolean {
    return this.contains(query, row.CustomerID, row.CustomerName, row.ProductID, row.ProductName, row.Rating, row.Comment, row.FeedbackStatus, row.FeedbackType);
  }

  protected async update(row: Review, status: string): Promise<void> {
    const approved = status === 'Approved' ? { ApprovedBy: 1, ApprovedAt: nowString() } : { ApprovedBy: null, ApprovedAt: null };
    if (await this.persist({ ...row, FeedbackStatus: status, ...approved })) this.toast.show(`Review marked as ${status}.`);
  }

  protected async remove(row: Review): Promise<void> {
    if (await this.removeRow(row, 'Delete this review?')) this.toast.show('Review deleted.');
  }

  protected exportCsv(): void {
    const fields: (keyof Review)[] = ['FeedbackID', 'CustomerID', 'CustomerName', 'ProductID', 'ProductName', 'Rating', 'Comment', 'CreatedAt', 'FeedbackStatus', 'FeedbackType', 'ApprovedBy', 'ApprovedAt'];
    downloadCsv('product-reviews-export.csv', fields, this.filtered().map((row) => fields.map((field) => row[field])));
    this.toast.show('Reviews exported to CSV.');
  }
}
