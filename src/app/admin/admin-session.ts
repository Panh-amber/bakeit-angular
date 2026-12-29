import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { readJson, writeJson } from '../core/storage';

export interface AdminUser {
  token: string;
  adminId: number;
  fullName: string;
  email: string;
  role: string;
  status: string;
  loginAt: string;
}

const SESSION_KEY = 'bakeit_admin_session';
const REDIRECT_KEY = 'bakeit_admin_redirect';

@Injectable({ providedIn: 'root' })
export class AdminSession {
  // Router và HttpClient lấy trễ để tránh phụ thuộc vòng với auth interceptor
  private readonly router = inject(Router);
  readonly session = signal<AdminUser | null>(readJson<AdminUser | null>(SESSION_KEY, null));

  async login(http: HttpClient, email: string, password: string): Promise<void> {
    const { token, admin } = await firstValueFrom(
      http.post<{ token: string; admin: Record<string, string> }>('/api/admin/login', { Email: email, Password: password }),
    );
    const session: AdminUser = {
      token,
      adminId: Number(admin['AdminID']),
      fullName: admin['FullName'],
      email: admin['Email'],
      role: admin['Role'],
      status: admin['AdminStatus'],
      loginAt: new Date().toISOString(),
    };
    writeJson(SESSION_KEY, session);
    this.session.set(session);

    const redirect = localStorage.getItem(REDIRECT_KEY);
    localStorage.removeItem(REDIRECT_KEY);
    await this.router.navigateByUrl(redirect?.startsWith('/admin/') ? redirect : '/admin/products');
  }

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(REDIRECT_KEY);
    this.session.set(null);
    void this.router.navigateByUrl('/admin/login');
  }

  expire(returnUrl: string): void {
    this.logout();
    this.rememberRedirect(returnUrl);
  }

  rememberRedirect(url: string): void {
    if (!url.startsWith('/admin/login')) localStorage.setItem(REDIRECT_KEY, url);
  }
}

export const adminGuard: CanActivateFn = (_route, state) => {
  const session = inject(AdminSession);
  if (session.session()?.token) return true;
  session.rememberRedirect(state.url);
  return inject(Router).createUrlTree(['/admin/login']);
};
