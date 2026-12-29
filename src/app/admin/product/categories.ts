import { Component, computed } from '@angular/core';
import { downloadCsv } from '../admin-api';
import { ListPage } from '../shared/list-page';
import { LIST_UI, PRODUCT_TABS, Stat } from '../shared/ui';

interface Subcategory {
  SubCategoryID: number;
  SubCategoryName: string;
  Description: string;
}
interface Category {
  CategoryID: number;
  CategoryName: string;
  Description: string;
  Subcategories: Subcategory[];
  Status?: string;
}

@Component({
  selector: 'admin-categories',
  imports: [...LIST_UI],
  template: `
    <admin-section heading="Product Management" crumb="Category Management" [stats]="stats()" [tabs]="tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" aria-label="Search category" placeholder="Search category..." />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <button type="button" class="secondary-btn product-action-btn" (click)="exportCsv()"><i class="fa-solid fa-download"></i> Export</button>
        <button type="button" class="primary-btn product-action-btn" (click)="add()"><i class="fa-solid fa-plus"></i> Add Category</button>
      </div>
      <div class="product-table-wrap">
        <table class="product-table category-table">
          <thead>
            <tr>
              <th adminSort="CategoryName" [list]="this">Category</th>
              <th>Description</th>
              <th adminSort="Subcategories" [list]="this">Subcategories</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (row of pageRows(); track row.CategoryID) {
              <tr>
                <td>
                  <div class="product-cell">
                    <div class="category-thumb">{{ row.CategoryName.charAt(0).toUpperCase() }}</div>
                    <div><h4>{{ row.CategoryName }}</h4><p>ID: {{ code(row) }}</p></div>
                  </div>
                </td>
                <td class="category-description">{{ row.Description }}</td>
                <td>
                  <div class="category-sub-list">
                    @for (sub of row.Subcategories.slice(0, 2); track sub.SubCategoryID) { <span class="category-sub">{{ sub.SubCategoryName }}</span> }
                    @empty { <span class="category-sub muted">No subcategories</span> }
                    @if (row.Subcategories.length > 2) { <span class="category-sub more">+{{ row.Subcategories.length - 2 }}</span> }
                  </div>
                </td>
                <td><span class="product-status in">{{ row.Status ?? 'Active' }}</span></td>
                <td>
                  <div class="row-actions">
                    <button type="button" aria-label="Edit category" (click)="edit(row)"><i class="fa-regular fa-pen-to-square"></i></button>
                    <button type="button" aria-label="View category info" (click)="open('view', row)"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="5" noun="categories"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" noun="categories" />

      @if (modal(); as m) {
        @let row = m.row;
        <admin-modal outside [heading]="m.mode === 'add' ? 'Add Category' : m.mode === 'edit' ? 'Edit Category Info' : 'Category Info'" (closed)="close()">
          @if (m.mode === 'view') {
            <div class="product-detail-grid">
              <span>ID</span><strong>{{ code(row) }}</strong>
              <span>Name</span><strong>{{ row.CategoryName }}</strong>
              <span>Description</span><strong>{{ row.Description }}</strong>
              <span>Subcategories</span><strong>{{ row.Subcategories.length }}</strong>
              <span>Status</span><strong>{{ row.Status ?? 'Active' }}</strong>
            </div>
            <div class="category-detail-list">
              @for (sub of row.Subcategories; track sub.SubCategoryID) {
                <div><strong>{{ sub.SubCategoryName }}</strong><p>{{ sub.Description }}</p></div>
              }
            </div>
            <div class="product-form-actions">
              <button type="button" class="secondary-btn" (click)="close()">Close</button>
              <button type="button" class="primary-btn" (click)="edit(row)">Edit Category</button>
            </div>
          } @else {
            <form class="product-form" #form="ngForm" (ngSubmit)="form.valid && save(row)">
              <div class="form-row"><label for="name">Category name</label><input id="name" name="name" [(ngModel)]="row.CategoryName" required /></div>
              <div class="form-row"><label for="description">Description</label><input id="description" name="description" [(ngModel)]="row.Description" required /></div>
              <div class="form-row"><label for="subs">Subcategories</label><textarea id="subs" name="subs" rows="5" placeholder="One subcategory per line" [(ngModel)]="subcategoryText"></textarea></div>
              <div class="product-form-actions">
                <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
                <button type="submit" class="primary-btn">{{ m.mode === 'add' ? 'Add Category' : 'Save Changes' }}</button>
              </div>
            </form>
          }
        </admin-modal>
      }
    </admin-section>
  `,
})
export class CategoriesPage extends ListPage<Category> {
  protected readonly dataset = 'Categories';
  protected readonly tabs = PRODUCT_TABS;
  protected subcategoryText = '';

  protected readonly stats = computed<Stat[]>(() => {
    const rows = this.rows();
    const subs = rows.reduce((total, row) => total + row.Subcategories.length, 0);
    return [
      { label: 'Total Categories', value: rows.length, note: 'All product groups', icon: 'fa-solid fa-layer-group' },
      { label: 'Subcategories', value: subs, note: 'Nested category lines', icon: 'fa-solid fa-sitemap', color: 'gold' },
      { label: 'Average Depth', value: rows.length ? Math.round(subs / rows.length) : 0, note: 'Subcategories per category', icon: 'fa-solid fa-chart-simple', color: 'brown' },
      { label: 'Active', value: rows.filter((row) => (row.Status ?? 'Active') === 'Active').length, note: 'Ready for product mapping', icon: 'fa-solid fa-circle-check' },
    ];
  });

  protected idOf(row: Category): number {
    return row.CategoryID;
  }

  protected code(row: Category): string {
    return `CAT-${String(row.CategoryID).padStart(4, '0')}`;
  }

  protected matches(row: Category, query: string): boolean {
    return this.contains(query, row.CategoryName, row.Description, ...row.Subcategories.map((sub) => sub.SubCategoryName));
  }

  protected override sortValue(row: Category, key: string): string | number {
    return key === 'Subcategories' ? row.Subcategories.length : super.sortValue(row, key);
  }

  protected add(): void {
    this.subcategoryText = '';
    this.open('add', { CategoryID: this.nextId(), CategoryName: '', Description: '', Subcategories: [] });
  }

  protected edit(row: Category): void {
    this.subcategoryText = row.Subcategories.map((sub) => sub.SubCategoryName).join('\n');
    this.open('edit', row);
  }

  protected save(row: Category): void {
    const names = this.subcategoryText.split('\n').map((name) => name.trim()).filter(Boolean);
    let nextSubId = row.Subcategories.reduce((max, sub) => Math.max(max, sub.SubCategoryID), row.CategoryID * 100);
    // Danh mục con đã có thì giữ nguyên mã và mô tả
    const Subcategories = names.map(
      (name) =>
        row.Subcategories.find((sub) => sub.SubCategoryName === name) ?? {
          SubCategoryID: ++nextSubId,
          SubCategoryName: name,
          Description: `Custom subcategory of ${row.CategoryName.trim()}.`,
        },
    );
    void this.persist({ ...row, CategoryName: row.CategoryName.trim(), Description: row.Description.trim(), Subcategories });
  }

  protected exportCsv(): void {
    downloadCsv(
      'categories.csv',
      ['CategoryID', 'CategoryName', 'Description', 'Subcategories', 'Status'],
      this.filtered().map((row) => [row.CategoryID, row.CategoryName, row.Description, row.Subcategories.map((sub) => sub.SubCategoryName).join('; '), row.Status ?? 'Active']),
    );
  }
}
