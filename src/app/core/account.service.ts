import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, Injector, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { readJson, writeJson } from './storage';

export interface Account {
  token: string;
  CustomerID: number;
  Email: string;
  FullName: string;
  Phone: string;
  LoyaltyPoint: number;
  Address: string;
}

const KEY = 'bakeit_account';

/** Thông báo lỗi do server trả về, hoặc câu mặc định khi không gọi được API. */
export function errorMessage(error: unknown, fallback = 'Không kết nối được máy chủ. Vui lòng thử lại.'): string {
  return error instanceof HttpErrorResponse && error.error?.message ? error.error.message : fallback;
}

@Injectable({ providedIn: 'root' })
export class AccountService {
  // Lấy HttpClient khi cần, vì interceptor cũng dùng service này
  private readonly injector = inject(Injector);
  private readonly current = signal<Account | null>(this.restore());
  readonly account = this.current.asReadonly();

  private get http(): HttpClient {
    return this.injector.get(HttpClient);
  }

  private restore(): Account | null {
    const saved = readJson<Account | null>(KEY, null);
    return saved?.token ? saved : null;
  }

  async login(Email: string, Password: string): Promise<Account> {
    const { token, member } = await firstValueFrom(
      this.http.post<{ token: string; member: Omit<Account, 'token' | 'Address'> }>('/api/members/login', { Email, Password }),
    );
    const account: Account = { ...member, token, Address: readJson<string>(this.addressKey(member.Email), '') };
    this.store(account);
    return account;
  }

  async register(form: { FullName: string; Email: string; Phone: string; Password: string }): Promise<Account> {
    await firstValueFrom(this.http.post('/api/members/register', form));
    return this.login(form.Email, form.Password);
  }

  async changePassword(Email: string, Password: string, CurrentPassword?: string): Promise<void> {
    await firstValueFrom(this.http.patch('/api/members/password', { Email, Password, CurrentPassword }));
  }

  /** Tên, SĐT và địa chỉ giao hàng mặc định lưu trên trình duyệt, như bản gốc. */
  updateProfile(change: Pick<Account, 'FullName' | 'Phone' | 'Address'>): void {
    const account = this.current();
    if (!account) return;
    this.store({ ...account, ...change });
    writeJson(this.addressKey(account.Email), change.Address);
  }

  logout(): void {
    this.http.post('/api/logout', {}).subscribe({ error: () => undefined });
    this.clear();
  }

  clear(): void {
    localStorage.removeItem(KEY);
    this.current.set(null);
  }

  private store(account: Account): void {
    writeJson(KEY, account);
    this.current.set(account);
  }

  private addressKey(email: string): string {
    return `bakeit_address_${email.toLowerCase()}`;
  }
}
