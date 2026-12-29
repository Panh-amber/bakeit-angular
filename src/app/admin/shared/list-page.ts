import { Directive, OnInit, computed, inject, linkedSignal, signal } from '@angular/core';
import { plain } from '../../core/format';
import { AdminApi, AdminToast } from '../admin-api';

export type ModalState<T> = { mode: 'add' | 'edit' | 'view'; row: T } | null;

/**
 * Phần chung của mọi trang danh sách trong admin: tải dữ liệu, tìm kiếm,
 * sắp xếp, phân trang và lưu. Trang con chỉ khai báo cột, bộ lọc và form.
 */
@Directive()
export abstract class ListPage<T extends object> implements OnInit {
  protected readonly api = inject(AdminApi);
  protected readonly toast = inject(AdminToast);

  protected abstract readonly dataset: string;
  protected abstract idOf(row: T): number;
  protected abstract matches(row: T, query: string): boolean;

  readonly pageSize = 8;
  readonly rows = signal<T[]>([]);
  readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  readonly search = signal('');
  readonly globalSearch = signal('');
  readonly sortKey = signal('');
  readonly sortAscending = signal(true);
  readonly modal = signal<ModalState<T>>(null);

  protected readonly query = computed(() => plain(this.search().trim() || this.globalSearch().trim()));

  readonly filtered = computed(() => {
    const query = this.query();
    const rows = this.rows().filter((row) => this.matches(row, query));
    const key = this.sortKey();
    if (!key) return this.defaultSort ? rows.sort((a, b) => this.defaultSort!(a, b)) : rows;
    const direction = this.sortAscending() ? 1 : -1;
    return rows.sort((a, b) => {
      const x = this.sortValue(a, key);
      const y = this.sortValue(b, key);
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * direction;
      return String(x).localeCompare(String(y), 'vi', { numeric: true, sensitivity: 'base' }) * direction;
    });
  });

  /** Tự về trang 1 mỗi khi kết quả lọc thay đổi. */
  readonly page = linkedSignal(() => {
    this.filtered();
    return 1;
  });
  readonly pageRows = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });

  protected defaultSort?: (a: T, b: T) => number;

  protected sortValue(row: T, key: string): string | number {
    const value = (row as Record<string, unknown>)[key];
    return typeof value === 'number' ? value : String(value ?? '');
  }

  protected contains(query: string, ...values: unknown[]): boolean {
    return !query || values.some((value) => plain(value).includes(query));
  }

  ngOnInit(): void {
    void this.load();
  }

  protected async load(): Promise<void> {
    try {
      const [rows] = await Promise.all([this.api.list<T>(this.dataset), this.loadRelated()]);
      this.rows.set(rows);
      this.state.set('ready');
    } catch {
      this.state.set('error');
    }
  }

  /** Dữ liệu phụ (tên sản phẩm, tên khách…) mà trang cần thêm. */
  protected async loadRelated(): Promise<void> {}

  sortBy(key: string): void {
    if (this.sortKey() === key) this.sortAscending.update((value) => !value);
    else {
      this.sortKey.set(key);
      this.sortAscending.set(true);
    }
  }

  protected nextId(start = 0): number {
    return this.rows().reduce((max, row) => Math.max(max, Number(this.idOf(row)) || 0), start) + 1;
  }

  open(mode: 'add' | 'edit' | 'view', row: T): void {
    this.modal.set({ mode, row: mode === 'view' ? row : structuredClone(row) });
  }

  close(): void {
    this.modal.set(null);
  }

  /** Lưu lên server rồi cập nhật bảng. Trả về false nếu lưu lỗi (giữ nguyên form). */
  protected async persist(row: T): Promise<boolean> {
    try {
      const saved = await this.api.save(this.dataset, this.idOf(row), row);
      this.rows.update((rows) => {
        const index = rows.findIndex((item) => this.idOf(item) === this.idOf(saved));
        return index < 0 ? [saved, ...rows] : rows.map((item, i) => (i === index ? saved : item));
      });
      this.modal.set(null);
      return true;
    } catch (error) {
      this.toast.error(error);
      return false;
    }
  }

  protected async removeRow(row: T, question: string): Promise<boolean> {
    if (!confirm(question)) return false;
    try {
      await this.api.remove(this.dataset, this.idOf(row));
      this.rows.update((rows) => rows.filter((item) => this.idOf(item) !== this.idOf(row)));
      this.modal.set(null);
      return true;
    } catch (error) {
      this.toast.error(error);
      return false;
    }
  }
}

/** Ô nhập số để trống nghĩa là không giới hạn. */
export function inRange(value: number, min: number | null, max: number | null): boolean {
  return (min === null || value >= min) && (max === null || value <= max);
}
