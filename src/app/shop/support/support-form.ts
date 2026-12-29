import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AccountService, errorMessage } from '../../core/account.service';

@Component({ selector: 'app-support-form', imports: [FormsModule], templateUrl: './support-form.html', styleUrl: './support.css' })
export class SupportFormPage {
  private readonly http = inject(HttpClient);
  private readonly account = inject(AccountService).account;
  protected readonly form = signal(this.blank());
  protected readonly message = signal<{ text: string; ok: boolean } | null>(null);
  protected readonly sending = signal(false);

  private blank() {
    const account = this.account();
    return {
      CustomerName: account?.FullName ?? '',
      CustomerEmail: account?.Email ?? '',
      CustomerPhone: account?.Phone ?? '',
      OrderID: null as number | null,
      RequestType: 'Support',
      RequestContent: '',
    };
  }

  protected async submit(valid: boolean | null): Promise<void> {
    const form = this.form();
    if (!valid || !form.CustomerName.trim() || !form.RequestContent.trim()) {
      this.message.set({ text: 'Vui lòng điền đầy đủ họ tên, email và nội dung cần hỗ trợ.', ok: false });
      return;
    }
    this.sending.set(true);
    try {
      const saved = await firstValueFrom(this.http.post<{ RequestID: number }>('/api/support-requests', { ...form, CustomerID: this.account()?.CustomerID }));
      this.form.set(this.blank());
      this.message.set({ text: `Đã gửi yêu cầu hỗ trợ #${saved.RequestID}. Bake it! sẽ phản hồi trong vòng 1-2 ngày làm việc.`, ok: true });
    } catch (error) {
      this.message.set({ text: errorMessage(error, 'Không gửi được yêu cầu. Vui lòng thử lại.'), ok: false });
    } finally {
      this.sending.set(false);
    }
  }
}
