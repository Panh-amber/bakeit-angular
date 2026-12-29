import { Component } from '@angular/core';
import { nowString } from '../../core/format';
import { BlogPost } from '../../core/models';
import { ListPage } from '../shared/list-page';
import { CONTENT_UI } from './content-ui';

@Component({
  selector: 'admin-blogs',
  imports: [...CONTENT_UI],
  template: `
    <content-topbar [(search)]="search" />
    <section class="page-header">
      <div><h1>Blog Management</h1><p>Create and manage bakery articles, recipes, and promotion posts.</p></div>
      <button type="button" class="primary-btn" (click)="add()"><i class="fa-solid fa-plus"></i>Add Blog Post</button>
    </section>
    <section class="content-card team-card">
      <div class="team-header"><div><h2>Blog Management</h2><p>Create, preview, edit and delete blog posts. Only published posts appear in the store.</p></div></div>
      <table class="team-table">
        <thead><tr><th>Thumbnail</th><th>Title</th><th>Category</th><th>Author</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          @for (row of pageRows(); track row.BlogID) {
            <tr class="clickable-row" (click)="open('view', row)">
              <td><content-image [src]="row.ImageURL" [alt]="row.Title" /></td>
              <td><strong>{{ row.Title }}</strong><p class="table-subtext">{{ row.Content.slice(0, 80) }}{{ row.Content.length > 80 ? '...' : '' }}</p></td>
              <td>{{ row.Category || 'Recipe' }}</td>
              <td>Admin #{{ row.AdminID }}<p class="table-subtext">{{ row.CreatedAt || '-' }}</p></td>
              <td><content-status [status]="row.PostStatus" /></td>
              <td>
                <div class="action-group" (click)="$event.stopPropagation()">
                  <button type="button" class="icon-action-btn" title="View" (click)="open('view', row)"><i class="fa-regular fa-eye"></i><span>View</span></button>
                  <button type="button" class="icon-action-btn" title="Edit" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i><span>Edit</span></button>
                  <button type="button" class="icon-action-btn danger-action" title="Delete" (click)="remove(row)"><i class="fa-regular fa-trash-can"></i><span>Delete</span></button>
                </div>
              </td>
            </tr>
          } @empty { <tr class="placeholder-row" adminEmpty [state]="state()" [span]="6" noun="blog posts"></tr> }
        </tbody>
      </table>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="blog posts" />
    </section>

    @if (modal(); as m) {
      @let row = m.row;
      @if (m.mode === 'view') {
        <content-modal heading="Blog Details" (closed)="close()">
          <div class="detail-hero"><content-image [src]="row.ImageURL" [alt]="row.Title" /></div>
          <div class="detail-meta">
            <span><i class="fa-regular fa-folder"></i> {{ row.Category || 'Recipe' }}</span>
            <span><i class="fa-regular fa-user"></i> Admin #{{ row.AdminID }}</span>
            <span><i class="fa-regular fa-calendar"></i> {{ row.CreatedAt || '-' }}</span>
            <content-status [status]="row.PostStatus" />
          </div>
          <h3 class="detail-title">{{ row.Title }}</h3>
          <p class="detail-copy">{{ row.Content || 'No content.' }}</p>
          <ng-container footer>
            <button type="button" class="secondary-btn" (click)="close()">Close</button>
            <button type="button" class="primary-btn" (click)="open('edit', row)">Edit Blog</button>
          </ng-container>
        </content-modal>
      } @else {
        <content-modal [heading]="m.mode === 'add' ? 'Add Blog Post' : 'Edit Blog Post'" (closed)="close()">
          <form id="blogForm" class="content-form" #form="ngForm" (ngSubmit)="form.valid && save(row, m.mode)">
            <div class="form-row"><label for="title">Blog title</label><input id="title" name="title" [(ngModel)]="row.Title" required placeholder="Example: 5 Tips for Baking Beginners" /></div>
            <div class="two-columns">
              <div class="form-row"><label for="category">Category</label><input id="category" name="category" [(ngModel)]="row.Category" placeholder="Recipe, Tips, Ingredients..." /></div>
              <div class="form-row"><label for="status">Status</label><select id="status" name="status" [(ngModel)]="row.PostStatus"><option>Published</option><option>Draft</option><option>Hidden</option></select></div>
            </div>
            <content-image-field label="Cover image (optional)" [(value)]="row.ImageURL" />
            <div class="form-row"><label for="content">Content</label><textarea id="content" name="content" [(ngModel)]="row.Content" required rows="7" placeholder="Write the blog content here..."></textarea></div>
          </form>
          <ng-container footer>
            <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
            <button type="submit" class="primary-btn" form="blogForm">{{ m.mode === 'add' ? 'Add Blog' : 'Save Blog' }}</button>
          </ng-container>
        </content-modal>
      }
    }
  `,
})
export class BlogsPage extends ListPage<BlogPost> {
  protected readonly dataset = 'BlogPost';

  protected idOf(row: BlogPost): number {
    return row.BlogID;
  }

  protected matches(row: BlogPost, query: string): boolean {
    return this.contains(query, row.Title, row.Category, row.Content, row.PostStatus);
  }

  protected add(): void {
    this.open('add', { BlogID: this.nextId(), AdminID: 1, Title: '', Category: 'Recipe', Content: '', ImageURL: '', CreatedAt: nowString(), PostStatus: 'Published' });
  }

  protected async save(row: BlogPost, mode: string): Promise<void> {
    const saved = await this.persist({ ...row, Title: row.Title.trim(), Category: row.Category.trim() || 'Recipe', Content: row.Content.trim() });
    if (saved) this.toast.show(mode === 'add' ? 'Blog post added successfully.' : 'Blog post updated successfully.');
  }

  protected async remove(row: BlogPost): Promise<void> {
    if (await this.removeRow(row, 'Delete this item?')) this.toast.show('Item deleted.');
  }
}
