import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Đọc/ghi dataset trên server. Mọi thay đổi trong trang admin được lưu vào thư mục datasets/. */
@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);

  list<T>(dataset: string): Promise<T[]> {
    return firstValueFrom(this.http.get<T[]>(`/api/data/${dataset}`));
  }

  save<T>(dataset: string, id: number | string, row: T): Promise<T> {
    return firstValueFrom(this.http.put<T>(`/api/data/${dataset}/${id}`, row));
  }

  async remove(dataset: string, id: number | string): Promise<void> {
    await firstValueFrom(this.http.delete(`/api/data/${dataset}/${id}`));
  }
}

@Injectable({ providedIn: 'root' })
export class AdminToast {
  readonly message = signal('');
  readonly visible = signal(false);
  private timer?: ReturnType<typeof setTimeout>;

  show(message: string): void {
    clearTimeout(this.timer);
    this.message.set(message);
    this.visible.set(true);
    this.timer = setTimeout(() => this.visible.set(false), 2600);
  }

  error(error: unknown, fallback = 'Cannot save changes. Please check that the API server is running.'): void {
    const message = error instanceof HttpErrorResponse ? error.error?.message : '';
    this.show(message || fallback);
  }
}

export function downloadCsv(fileName: string, header: string[], rows: unknown[][]): void {
  const cell = (value: unknown) => {
    let text = String(value ?? '');
    // Chặn Excel hiểu nội dung khách nhập là công thức
    if (/^[=+\-@]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = [header, ...rows].map((row) => row.map(cell).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

/** Danh sách giá trị khác nhau của một cột, dùng cho các ô lọc. */
export function distinct<T>(rows: T[], pick: (row: T) => string | null | undefined): string[] {
  return [...new Set(rows.map(pick).filter((v): v is string => Boolean(v)))].sort((a, b) =>
    a.localeCompare(b, 'vi', { sensitivity: 'base' }),
  );
}
