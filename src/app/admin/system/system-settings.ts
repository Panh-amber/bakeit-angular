import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { plain } from '../../core/format';
import { AdminToast, downloadCsv } from '../admin-api';
import { Member, Settings, SettingsService, avatarFor } from '../settings.service';
import { ContentTopbar } from '../shared/ui';

type TabName = 'team' | 'account' | 'setting';

@Component({
  selector: 'admin-system-settings',
  imports: [FormsModule, ContentTopbar],
  templateUrl: './system-settings.html',
})
export class SystemSettingsPage {
  private readonly service = inject(SettingsService);
  private readonly toast = inject(AdminToast);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly tabs: { name: TabName; label: string }[] = [
    { name: 'team', label: 'Team Members' },
    { name: 'account', label: 'Account Info' },
    { name: 'setting', label: 'Settings' },
  ];
  protected readonly tab = toSignal(this.route.queryParamMap.pipe(map((params) => (params.get('tab') as TabName) || 'team')), { requireSync: true });
  protected readonly search = signal('');
  protected readonly members = computed(() => this.service.settings()?.members ?? []);
  protected readonly visibleMembers = computed(() => {
    const query = plain(this.search().trim());
    return this.members().filter((member) => [member.name, member.username, member.role].some((text) => plain(text).includes(query)));
  });

  private readonly selectedId = signal('');
  /** Bản nháp để sửa; chỉ ghi lên server khi bấm nút lưu. */
  protected readonly account = linkedSignal<Member | null>(() => {
    const member = this.members().find((item) => item.employeeId === this.selectedId()) ?? this.members()[0];
    return member ? structuredClone(member) : null;
  });
  protected readonly form = linkedSignal<Settings | null>(() => {
    const settings = this.service.settings();
    return settings ? structuredClone(settings) : null;
  });
  protected readonly newMember = signal<{ name: string; username: string; status: string; role: string } | null>(null);

  protected showTab(tab: TabName): void {
    void this.router.navigate([], { queryParams: { tab }, replaceUrl: true });
  }

  protected select(member: Member): void {
    this.selectedId.set(member.employeeId);
    this.showTab('account');
  }

  private async store(change: Partial<Settings>, message: string): Promise<boolean> {
    const settings = this.service.settings();
    if (!settings) return false;
    try {
      await this.service.save({ ...settings, ...change });
      this.toast.show(message);
      return true;
    } catch (error) {
      this.toast.error(error);
      return false;
    }
  }

  protected remove(member: Member): void {
    if (!confirm(`Remove ${member.name} from the team?`)) return;
    void this.store({ members: this.members().filter((item) => item.employeeId !== member.employeeId) }, 'Member removed.');
  }

  protected updateAccount(account: Member): void {
    void this.store({ members: this.members().map((item) => (item.employeeId === account.employeeId ? account : item)) }, 'Account updated successfully!');
  }

  protected saveSettings(form: Settings): void {
    void this.store({ general: form.general, notifications: form.notifications }, 'Settings saved successfully!');
  }

  protected openAdd(): void {
    this.newMember.set({ name: '', username: '', status: 'Online', role: 'Store Manager' });
  }

  protected async addMember(draft: { name: string; username: string; status: string; role: string }): Promise<void> {
    const highest = this.members().reduce((max, member) => Math.max(max, Number(member.employeeId.replace(/\D/g, '')) || 0), 0);
    const handle = draft.username.trim().replace(/^@/, '');
    const member: Member = {
      employeeId: `EMP${String(highest + 1).padStart(3, '0')}`,
      name: draft.name.trim(),
      username: `@${handle}`,
      avatar: avatarFor(draft.name.trim()),
      email: `${handle}@mycogenbakery.com`,
      phone: 'Not updated',
      gender: 'Not updated',
      birthday: 'Not updated',
      address: 'Ho Chi Minh City',
      status: draft.status,
      joinDate: new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date()),
      lastActive: 'Just now',
      role: draft.role,
      branch: 'District 1 Branch',
      shift: 'Morning Shift',
      bio: 'New bakery employee profile.',
      stats: { orders: 0, monthlyRevenue: 0, rating: 0, attendance: 100 },
      skills: [{ name: 'Customer Service', level: 70 }],
      activities: [{ title: 'New user created', time: 'Just now' }],
    };
    if (await this.store({ members: [...this.members(), member] }, 'Member added.')) {
      this.newMember.set(null);
      this.select(member);
    }
  }

  protected exportCsv(): void {
    downloadCsv(
      'team-members.csv',
      ['Full Name', 'Username', 'Status', 'Join Date', 'Last Active', 'Role'],
      this.members().map((member) => [member.name, member.username, member.status, member.joinDate, member.lastActive, member.role]),
    );
  }
}
