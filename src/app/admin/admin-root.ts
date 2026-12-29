import { Component, ViewEncapsulation, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AdminToast } from './admin-api';
import { SettingsService } from './settings.service';

/** Vùng admin: nạp CSS admin (chỉ có hiệu lực bên trong .admin-root). */
@Component({
  selector: 'admin-root',
  imports: [RouterOutlet],
  encapsulation: ViewEncapsulation.None,
  styleUrl: './admin.scss',
  template: `
    <div class="admin-root" [class.dark-theme]="settings.dark()">
      <router-outlet />
      <div class="content-toast" role="status" [class.show-toast]="toast.visible()">{{ toast.message() }}</div>
    </div>
  `,
})
export class AdminRoot {
  protected readonly settings = inject(SettingsService);
  protected readonly toast = inject(AdminToast);
}
