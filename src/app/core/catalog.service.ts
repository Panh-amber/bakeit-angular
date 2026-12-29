import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Product } from './models';
import { readJson, writeJson } from './storage';

const NEW_KEY = 'bakeit_new_product_ids';
const NEW_COUNT = 10;

/** Danh sách sản phẩm dùng chung cho cả cửa hàng, chỉ tải một lần. */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  readonly products = signal<Product[]>([]);
  readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  readonly byId = computed(() => new Map(this.products().map((product) => [product.id, product])));
  /** 10 sản phẩm ngẫu nhiên gắn nhãn "Mới", giữ nguyên trong một phiên. */
  readonly newIds = signal<ReadonlySet<number>>(new Set());

  constructor() {
    inject(HttpClient)
      .get<Product[]>('/api/data/Products')
      .subscribe({
        next: (products) => {
          this.newIds.set(this.pickNewIds(products.map((product) => product.id)));
          this.products.set(products);
          this.state.set('ready');
        },
        error: () => this.state.set('error'),
      });
  }

  private pickNewIds(ids: number[]): Set<number> {
    const stored = readJson<number[]>(NEW_KEY, [], sessionStorage);
    if (stored.length === Math.min(NEW_COUNT, ids.length) && stored.every((id) => ids.includes(id))) return new Set(stored);
    const pool = [...ids];
    const picked: number[] = [];
    while (picked.length < NEW_COUNT && pool.length) picked.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
    writeJson(NEW_KEY, picked, sessionStorage);
    return new Set(picked);
  }
}
