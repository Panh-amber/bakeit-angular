import { Component } from '@angular/core';
import { ListPage } from '../shared/list-page';
import { CONTENT_UI } from './content-ui';

interface Banner {
  BannerID: number;
  AdminID: number;
  Title: string;
  ImageURL: string;
  LinkURL: string;
  StartDate: string;
  BannerStatus: string;
}

@Component({
  selector: 'admin-banners',
  imports: [...CONTENT_UI],
  template: `
    <content-topbar [(search)]="search" />
    <section class="page-header">
      <div><h1>Banner Management</h1><p>Manage homepage banners and promotional images.</p></div>
      <button type="button" class="primary-btn" (click)="add()"><i class="fa-solid fa-plus"></i>Add Banner</button>
    </section>
    <section class="content-card team-card">
      <div class="team-header"><div><h2>Banner Management</h2><p>Add, preview, edit and delete homepage promotional banners.</p></div></div>
      <table class="team-table">
        <thead><tr><th>Preview</th><th>Title</th><th>Link / Position</th><th>Start Date</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          @for (row of pageRows(); track row.BannerID) {
            <tr class="clickable-row" (click)="open('view', row)">
              <td><content-image [src]="row.ImageURL" [alt]="row.Title" /></td>
              <td><strong>{{ row.Title }}</strong></td>
              <td>{{ row.LinkURL || '-' }}</td>
              <td>{{ row.StartDate || '-' }}</td>
              <td><content-status [status]="row.BannerStatus" /></td>
              <td>
                <div class="action-group" (click)="$event.stopPropagation()">
                  <button type="button" class="icon-action-btn" title="View" (click)="open('view', row)"><i class="fa-regular fa-eye"></i><span>View</span></button>
                  <button type="button" class="icon-action-btn" title="Edit" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i><span>Edit</span></button>
                  <button type="button" class="icon-action-btn danger-action" title="Delete" (click)="remove(row)"><i class="fa-regular fa-trash-can"></i><span>Delete</span></button>
                </div>
              </td>
            </tr>
          } @empty { <tr class="placeholder-row" adminEmpty [state]="state()" [span]="6" noun="banners"></tr> }
        </tbody>
      </table>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="banners" />
    </section>

    @if (modal(); as m) {
      @let row = m.row;
      @if (m.mode === 'view') {
        <content-modal heading="Banner Details" (closed)="close()">
          <div class="detail-hero"><content-image [src]="row.ImageURL" [alt]="row.Title" /></div>
          <div class="detail-meta">
            <span><i class="fa-regular fa-image"></i> Banner #{{ row.BannerID }}</span>
            <span><i class="fa-solid fa-link"></i> {{ row.LinkURL || '-' }}</span>
            <span><i class="fa-regular fa-calendar"></i> {{ row.StartDate || '-' }}</span>
            <content-status [status]="row.BannerStatus" />
          </div>
          <h3 class="detail-title">{{ row.Title }}</h3>
          <ng-container footer>
            <button type="button" class="secondary-btn" (click)="close()">Close</button>
            <button type="button" class="primary-btn" (click)="open('edit', row)">Edit Banner</button>
          </ng-container>
        </content-modal>
      } @else {
        <content-modal [heading]="m.mode === 'add' ? 'Add Banner' : 'Edit Banner'" (closed)="close()">
          <form id="bannerForm" class="content-form" #form="ngForm" (ngSubmit)="form.valid && save(row, m.mode)">
            <div class="form-row"><label for="title">Banner title</label><input id="title" name="title" [(ngModel)]="row.Title" required placeholder="Example: Banner Slide 1" /></div>
            <content-image-field label="Banner image" [(value)]="row.ImageURL" />
            <div class="form-row"><label for="link">Link URL</label><input id="link" name="link" [(ngModel)]="row.LinkURL" placeholder="/products" /></div>
            <div class="two-columns">
              <div class="form-row"><label for="start">Start date</label><input id="start" name="start" type="date" [(ngModel)]="row.StartDate" /></div>
              <div class="form-row"><label for="status">Status</label><select id="status" name="status" [(ngModel)]="row.BannerStatus"><option>Active</option><option>Hidden</option><option>Draft</option></select></div>
            </div>
          </form>
          <ng-container footer>
            <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
            <button type="submit" class="primary-btn" form="bannerForm">{{ m.mode === 'add' ? 'Add Banner' : 'Save Banner' }}</button>
          </ng-container>
        </content-modal>
      }
    }
  `,
})
export class BannersPage extends ListPage<Banner> {
  protected readonly dataset = 'Banners';

  protected idOf(row: Banner): number {
    return row.BannerID;
  }

  protected matches(row: Banner, query: string): boolean {
    return this.contains(query, row.Title, row.LinkURL, row.BannerStatus);
  }

  protected add(): void {
    this.open('add', { BannerID: this.nextId(), AdminID: 1, Title: '', ImageURL: '', LinkURL: '', StartDate: '', BannerStatus: 'Active' });
  }

  protected async save(row: Banner, mode: string): Promise<void> {
    if (await this.persist({ ...row, Title: row.Title.trim() })) this.toast.show(mode === 'add' ? 'Banner added successfully.' : 'Banner updated successfully.');
  }

  protected async remove(row: Banner): Promise<void> {
    if (await this.removeRow(row, 'Delete this item?')) this.toast.show('Item deleted.');
  }
}
