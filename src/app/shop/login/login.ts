import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AccountService, errorMessage } from '../../core/account.service';
import { ToastService } from '../../core/toast.service';

@Component({ selector: 'app-login', imports: [FormsModule, RouterLink], templateUrl: './login.html' })
export class LoginPage {
  private readonly accounts = inject(AccountService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly mode = signal<'login' | 'register'>('login');
  protected readonly login = signal({ email: '', password: '' });
  protected readonly register = signal({ fullName: '', email: '', phone: '', password: '', confirm: '' });
  protected readonly showPassword = signal(false);
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  protected readonly reset = signal<{ email: string; password: string; confirm: string } | null>(null);
  protected readonly resetMessage = signal<{ text: string; ok: boolean } | null>(null);

  protected readonly field = 'w-full border border-stone-200 rounded-xl pl-9 pr-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#4a3329]';
  protected readonly label = 'text-[11px] font-bold text-stone-500 block uppercase tracking-wider';
  protected readonly submitButton = 'w-full bg-[#4a3329] hover:bg-[#33221a] text-white text-xs font-semibold py-3 rounded-xl transition shadow-sm tracking-wide uppercase disabled:opacity-60';

  protected switchMode(): void {
    this.mode.update((mode) => (mode === 'login' ? 'register' : 'login'));
    this.error.set('');
  }

  protected submitLogin(): Promise<void> {
    const { email, password } = this.login();
    return this.run(async () => {
      const account = await this.accounts.login(email.trim(), password.trim());
      this.toast.show(`🎉 Chào mừng ${account.FullName} quay trở lại Bake it!`);
    });
  }

  protected async submitRegister(): Promise<void> {
    const { fullName, email, phone, password, confirm } = this.register();
    if (password.trim() !== confirm.trim()) {
      this.error.set('Mật khẩu nhập lại không khớp!');
      return;
    }
    await this.run(async () => {
      await this.accounts.register({ FullName: fullName.trim(), Email: email.trim(), Phone: phone.trim(), Password: password.trim() });
      this.toast.show('🎉 Đăng ký thành viên thành công!');
    });
  }

  private async run(action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.error.set('');
    this.busy.set(true);
    try {
      await action();
      await this.router.navigateByUrl('/account');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected openReset(): void {
    this.resetMessage.set(null);
    this.reset.set({ email: this.login().email, password: '', confirm: '' });
  }

  /** Bấm ra ngoài hộp thoại thì đóng. */
  protected backdrop(event: Event): void {
    if (event.target === event.currentTarget) this.reset.set(null);
  }

  protected async submitReset(form: { email: string; password: string; confirm: string }): Promise<void> {
    if (form.password.trim().length < 6) {
      this.resetMessage.set({ text: 'Mật khẩu mới phải có tối thiểu 6 ký tự.', ok: false });
      return;
    }
    if (form.password !== form.confirm) {
      this.resetMessage.set({ text: 'Mật khẩu nhập lại không khớp.', ok: false });
      return;
    }
    try {
      await this.accounts.changePassword(form.email.trim(), form.password.trim());
      this.login.set({ email: form.email.trim(), password: form.password.trim() });
      this.resetMessage.set({ text: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.', ok: true });
      setTimeout(() => this.reset.set(null), 1200);
    } catch (error) {
      this.resetMessage.set({ text: errorMessage(error), ok: false });
    }
  }
}
