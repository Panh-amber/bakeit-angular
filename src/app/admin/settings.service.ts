import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AdminSession } from './admin-session';

export interface Member {
  employeeId: string;
  name: string;
  username: string;
  avatar: string;
  email: string;
  phone: string;
  gender: string;
  birthday: string;
  address: string;
  status: string;
  joinDate: string;
  lastActive: string;
  role: string;
  branch: string;
  shift: string;
  bio: string;
  stats: { orders: number; monthlyRevenue: number; rating: number; attendance: number };
  skills: { name: string; level: number }[];
  activities: { title: string; time: string }[];
}

export interface Settings {
  currentUser: string;
  general: { websiteName: string; description: string; language: string; timezone: string; theme: string; status: string };
  notifications: { email: boolean; order: boolean; review: boolean; loginAlert: boolean };
  members: Member[];
}

export const avatarFor = (name: string) => `https://api.dicebear.com/9.x/personas/svg?seed=${encodeURIComponent(name)}`;

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(AdminSession);

  readonly settings = signal<Settings | null>(null);
  readonly dark = computed(() => this.settings()?.general.theme === 'Dark');

  /** Hồ sơ của người đang đăng nhập; tài khoản không có trong danh sách nhân viên thì dựng hồ sơ tối thiểu. */
  readonly profile = computed<Member | null>(() => {
    const session = this.session.session();
    if (!session) return null;
    return (
      this.settings()?.members.find((member) => member.email === session.email) ?? {
        employeeId: `ADMIN${session.adminId}`,
        name: session.fullName,
        username: session.email,
        avatar: avatarFor(session.fullName || session.email),
        email: session.email,
        phone: 'Not updated',
        gender: 'Not updated',
        birthday: 'Not updated',
        address: 'Not updated',
        status: session.status || 'Active',
        joinDate: 'Not updated',
        lastActive: 'Just now',
        role: session.role,
        branch: 'Admin',
        shift: 'Not updated',
        bio: 'Administrator account from login dataset.',
        stats: { orders: 0, monthlyRevenue: 0, rating: 0, attendance: 100 },
        skills: [{ name: 'Admin Access', level: 100 }],
        activities: [{ title: 'Logged in to admin dashboard', time: 'Just now' }],
      }
    );
  });

  async load(): Promise<void> {
    this.settings.set(await firstValueFrom(this.http.get<Settings>('/api/data/Settings')));
  }

  async save(settings: Settings): Promise<void> {
    this.settings.set(await firstValueFrom(this.http.put<Settings>('/api/data/Settings', settings)));
  }
}
