import { Injectable, computed, inject, signal } from '@angular/core';
import { CatalogService } from './catalog.service';
import { Product } from './models';
import { readJson, writeJson } from './storage';

interface CartEntry {
  id: number;
  qty: number;
}

export interface CartLine extends Product {
  qty: number;
  subtotal: number;
}

const CART_KEY = 'BAKEIT_CART';
const SELECTED_KEY = 'BAKEIT_SELECTED_CART_IDS';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly catalog = inject(CatalogService);
  private readonly entries = signal<CartEntry[]>(readJson<CartEntry[]>(CART_KEY, []));
  private readonly selection = signal<ReadonlySet<number>>(new Set(readJson<number[]>(SELECTED_KEY, this.entries().map((entry) => entry.id), sessionStorage)));

  readonly count = computed(() => this.entries().reduce((sum, entry) => sum + entry.qty, 0));
  readonly lines = computed<CartLine[]>(() =>
    this.entries().flatMap(({ id, qty }) => {
      const product = this.catalog.byId().get(id);
      return product ? [{ ...product, qty, subtotal: product.price * qty }] : [];
    }),
  );
  /** Các dòng được tick, cũng là những gì sẽ thanh toán. */
  readonly selectedLines = computed(() => this.lines().filter((line) => this.selection().has(line.id)));
  readonly selectedTotal = computed(() => this.selectedLines().reduce((sum, line) => sum + line.subtotal, 0));

  add(id: number, qty = 1): void {
    const exists = this.entries().some((entry) => entry.id === id);
    this.save(exists ? this.entries().map((entry) => (entry.id === id ? { id, qty: entry.qty + qty } : entry)) : [...this.entries(), { id, qty }]);
    this.toggle(id, true);
  }

  setQty(id: number, qty: number): void {
    const safe = Math.max(1, Math.floor(Number(qty)) || 1);
    this.save(this.entries().map((entry) => (entry.id === id ? { id, qty: safe } : entry)));
  }

  remove(...ids: number[]): void {
    this.save(this.entries().filter((entry) => !ids.includes(entry.id)));
    this.select([...this.selection()].filter((id) => !ids.includes(id)));
  }

  isSelected(id: number): boolean {
    return this.selection().has(id);
  }

  toggle(id: number, selected: boolean): void {
    const ids = new Set(this.selection());
    if (selected) ids.add(id);
    else ids.delete(id);
    this.select([...ids]);
  }

  select(ids: number[]): void {
    this.selection.set(new Set(ids));
    writeJson(SELECTED_KEY, ids, sessionStorage);
  }

  private save(entries: CartEntry[]): void {
    this.entries.set(entries);
    writeJson(CART_KEY, entries);
  }
}
