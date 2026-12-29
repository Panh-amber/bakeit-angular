import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { distinct, downloadCsv } from '../admin-api';
import { ListPage } from './list-page';
import { LIST_UI, Stat, Tab } from './ui';

type Row = Record<string, string | number>;

export interface EntityField {
  name: string;
  label: string;
  type?: 'number' | 'date' | 'datetime' | 'password';
  readonly?: boolean;
  select?: string[];
}

export interface EntityConfig {
  dataset: string;
  singular: string;
  heading: string;
  crumb: string;
  searchHint: string;
  startId: number;
  groupField: string;
  statusField?: string;
  fields: EntityField[];
  columns: string[];
  tabs: Tab[];
  icons: [string, string, string, string];
  notes: [string, string, string, string];
}

const GOOD = ['Active', 'Available', 'Open'];

/** Trang danh sách dựng theo cấu hình, dùng cho Batch, Cart, Cart Item và Administrator. */
@Component({
  selector: 'admin-entity-page',
  imports: [...LIST_UI],
  template: `
    <admin-section [heading]="config.heading" [crumb]="config.crumb" [stats]="stats()" [tabs]="config.tabs" [(search)]="globalSearch">
      <div class="product-toolbar">
        <div class="table-search">
          <input type="search" [(ngModel)]="search" [placeholder]="config.searchHint" [attr.aria-label]="config.searchHint" />
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        @if (config.statusField) {
          <select class="product-select" [(ngModel)]="status" aria-label="Filter by status">
            <option value="all">All statuses</option>
            @for (item of statuses(); track item) { <option [value]="item">{{ item }}</option> }
          </select>
        }
        <button type="button" class="secondary-btn product-action-btn" (click)="exportCsv()"><i class="fa-solid fa-download"></i> Export</button>
        <button type="button" class="primary-btn product-action-btn" (click)="add()"><i class="fa-solid fa-plus"></i> Add</button>
      </div>
      <div class="product-table-wrap">
        <table class="product-table">
          <thead>
            <tr>
              @for (column of columns; track column.name) { <th [adminSort]="column.name" [list]="this">{{ column.label }}</th> }
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (row of pageRows(); track idOf(row)) {
              <tr>
                @for (column of columns; track column.name) {
                  <td>
                    @if (column.name === config.statusField) { <span class="product-status {{ statusClass(row[column.name]) }}">{{ row[column.name] }}</span> }
                    @else { {{ row[column.name] }} }
                  </td>
                }
                <td>
                  <div class="row-actions">
                    <button type="button" aria-label="Edit" (click)="open('edit', row)"><i class="fa-regular fa-pen-to-square"></i></button>
                    <button type="button" aria-label="View" (click)="open('view', row)"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr adminEmpty [state]="state()" [span]="columns.length + 1"></tr>
            }
          </tbody>
        </table>
      </div>
      <admin-pager [(page)]="page" [total]="filtered().length" />

      @if (modal(); as m) {
        @let row = m.row;
        <admin-modal outside [heading]="m.mode === 'add' ? 'Add ' + config.singular : m.mode === 'edit' ? 'Edit ' + config.singular : config.singular + ' Info'" (closed)="close()">
          @if (m.mode === 'view') {
            <div class="product-detail-grid">
              @for (field of config.fields; track field.name) {
                @if (field.type !== 'password') { <span>{{ field.label }}</span><strong>{{ row[field.name] }}</strong> }
              }
            </div>
            <div class="product-form-actions">
              <button type="button" class="secondary-btn" (click)="close()">Close</button>
              <button type="button" class="primary-btn" (click)="open('edit', row)">Edit</button>
            </div>
          } @else {
            <form class="product-form" #form="ngForm" (ngSubmit)="form.valid && persist(row)">
              @for (field of config.fields; track field.name) {
                <div class="form-row">
                  <label [for]="field.name">{{ field.label }}</label>
                  @if (field.select) {
                    <select [id]="field.name" [name]="field.name" [(ngModel)]="row[field.name]">
                      @for (option of field.select; track option) { <option [value]="option">{{ option }}</option> }
                    </select>
                  } @else if (field.type === 'number') {
                    <input [id]="field.name" [name]="field.name" type="number" min="0" [readonly]="field.readonly" [(ngModel)]="row[field.name]" required />
                  } @else if (field.type === 'password') {
                    <input [id]="field.name" [name]="field.name" type="password" autocomplete="new-password" [placeholder]="m.mode === 'edit' ? 'Leave empty to keep the current password' : ''" [(ngModel)]="row[field.name]" [required]="m.mode === 'add'" />
                  } @else {
                    <input [id]="field.name" [name]="field.name" [type]="field.type === 'date' ? 'date' : field.type === 'datetime' ? 'datetime-local' : 'text'" [readonly]="field.readonly" [(ngModel)]="row[field.name]" required />
                  }
                </div>
              }
              <div class="product-form-actions">
                <button type="button" class="secondary-btn" (click)="close()">Cancel</button>
                <button type="submit" class="primary-btn">Save</button>
              </div>
            </form>
          }
        </admin-modal>
      }
    </admin-section>
  `,
})
export class EntityPage extends ListPage<Row> {
  protected readonly config = inject(ActivatedRoute).snapshot.data['entity'] as EntityConfig;
  protected readonly dataset = this.config.dataset;
  protected readonly columns = this.config.columns.map((name) => this.config.fields.find((field) => field.name === name)!);
  protected readonly status = signal('all');
  protected readonly statuses = computed(() => distinct(this.rows(), (row) => String(this.statusOf(row) ?? '')));

  protected readonly stats = computed<Stat[]>(() => {
    const rows = this.rows();
    const { icons, notes, groupField, statusField } = this.config;
    const active = statusField ? rows.filter((row) => GOOD.includes(String(row[statusField]))).length : rows.length;
    return [
      { label: 'Total Rows', value: rows.length, note: notes[0], icon: icons[0] },
      { label: 'Unique Groups', value: new Set(rows.map((row) => row[groupField])).size, note: notes[1], icon: icons[1], color: 'gold' },
      { label: 'Active', value: active, note: notes[2], icon: icons[2] },
      { label: 'Other Status', value: rows.length - active, note: notes[3], icon: icons[3], color: 'brown' },
    ];
  });

  protected idOf(row: Row): number {
    return Number(row[this.config.fields[0].name]);
  }

  private statusOf(row: Row): string | number | undefined {
    return this.config.statusField ? row[this.config.statusField] : undefined;
  }

  protected statusClass(value: string | number): string {
    if (GOOD.includes(String(value))) return 'in';
    return ['Inactive', 'Expired'].includes(String(value)) ? 'low' : 'out';
  }

  protected matches(row: Row, query: string): boolean {
    return (this.status() === 'all' || this.statusOf(row) === this.status()) && this.contains(query, ...this.config.fields.map((field) => row[field.name]));
  }

  protected add(): void {
    const now = new Date().toISOString();
    const row: Row = {};
    for (const field of this.config.fields) {
      if (field.select) row[field.name] = field.select[0];
      else if (field.type === 'number') row[field.name] = 0;
      else if (field.type === 'date') row[field.name] = now.slice(0, 10);
      else if (field.type === 'datetime') row[field.name] = now.slice(0, 16);
      else row[field.name] = '';
    }
    row[this.config.fields[0].name] = this.nextId(this.config.startId);
    this.open('add', row);
  }

  override open(mode: 'add' | 'edit' | 'view', row: Row): void {
    const copy = { ...row };
    if (mode === 'edit') {
      for (const field of this.config.fields) {
        if (field.type === 'datetime') copy[field.name] = String(copy[field.name] ?? '').slice(0, 16);
        if (field.type === 'password') copy[field.name] = '';
      }
    }
    super.open(mode, copy);
  }

  protected exportCsv(): void {
    const fields = this.config.fields.filter((field) => field.type !== 'password');
    downloadCsv(`${this.config.dataset}.csv`, fields.map((field) => field.name), this.filtered().map((row) => fields.map((field) => row[field.name])));
  }
}
