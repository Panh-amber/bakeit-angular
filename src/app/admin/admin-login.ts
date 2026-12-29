import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminSession } from './admin-session';

@Component({
  selector: 'admin-login',
  imports: [FormsModule],
  template: `
    <main class="admin-login-page">
      <div class="login-shell">
        <section class="login-panel" aria-labelledby="loginTitle">
          <div class="login-brand"><img src="/admin/images/logo.jpg" alt="BakeIt" /></div>
          <div class="login-heading">
            <h1 id="loginTitle">Admin Login</h1>
            <p>Sign in to manage products, orders, customers, and store operations.</p>
          </div>
          <form class="login-form" (ngSubmit)="submit()">
            <div class="form-row">
              <label for="adminEmail">Account email</label>
              <input id="adminEmail" name="email" type="email" autocomplete="username" placeholder="samsam@mycogenbakery.com" [(ngModel)]="email" required />
            </div>
            <div class="form-row">
              <label for="adminPassword">Password</label>
              <input id="adminPassword" name="password" type="password" autocomplete="current-password" placeholder="Enter password" [(ngModel)]="password" required />
            </div>
            <p class="login-message error" role="alert">{{ error() }}</p>
            <button type="submit" class="primary-btn login-submit" [disabled]="busy()">
              @if (busy()) { <i class="fa-solid fa-spinner fa-spin"></i> Signing in }
              @else { <i class="fa-solid fa-right-to-bracket"></i> Log in }
            </button>
          </form>
        </section>
      </div>
    </main>
  `,
})
export class AdminLogin {
  private readonly http = inject(HttpClient);
  private readonly session = inject(AdminSession);
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  protected async submit(): Promise<void> {
    this.error.set('');
    this.busy.set(true);
    try {
      await this.session.login(this.http, this.email().trim(), this.password());
    } catch (error) {
      const message = error instanceof HttpErrorResponse ? error.error?.message : '';
      this.error.set(message || 'Cannot sign in right now. Please check that the API server is running.');
    } finally {
      this.busy.set(false);
    }
  }
}
