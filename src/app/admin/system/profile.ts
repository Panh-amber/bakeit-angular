import { Component, computed, inject, signal } from '@angular/core';
import { plain } from '../../core/format';
import { SettingsService } from '../settings.service';
import { ContentTopbar } from '../shared/ui';

@Component({
  selector: 'admin-profile',
  imports: [ContentTopbar],
  template: `
    <content-topbar [(search)]="search" placeholder="Search employee profile..." />
    <section class="page-header"><div><h1>My Profile</h1><p>View bakery employee information, performance and recent activities.</p></div></section>
    @if (profile(); as p) {
      <section class="profile-page-layout">
        <div class="profile-card profile-summary-card">
          <img class="profile-main-avatar" [src]="p.avatar" alt="Employee Avatar" />
          <h2>{{ p.name }}</h2>
          <p>{{ p.role }}</p>
          <span class="member-status {{ p.status.toLowerCase() }}">{{ p.status }}</span>
          <div class="profile-mini-info">
            <div><strong>{{ p.employeeId }}</strong><span>Employee ID</span></div>
            <div><strong>{{ p.branch }}</strong><span>Branch</span></div>
            <div><strong>{{ p.shift }}</strong><span>Shift</span></div>
          </div>
        </div>
        <div class="profile-card">
          <h2>Employee Information</h2>
          <div class="profile-info-grid">
            <div><label>Email</label><p>{{ p.email }}</p></div>
            <div><label>Phone</label><p>{{ p.phone }}</p></div>
            <div><label>Gender</label><p>{{ p.gender }}</p></div>
            <div><label>Birthday</label><p>{{ p.birthday }}</p></div>
            <div><label>Hire Date</label><p>{{ p.joinDate }}</p></div>
            <div><label>Address</label><p>{{ p.address }}</p></div>
          </div>
          <div class="profile-bio"><label>Bio</label><p>{{ p.bio }}</p></div>
        </div>
      </section>
      <section class="profile-stats-grid">
        <div class="profile-stat-card"><i class="fa-solid fa-receipt"></i><div><h3>{{ p.stats.orders }}</h3><p>Total Orders</p></div></div>
        <div class="profile-stat-card"><i class="fa-solid fa-sack-dollar"></i><div><h3>{{ (p.stats.monthlyRevenue / 1000000).toFixed(0) }}M VND</h3><p>Monthly Revenue</p></div></div>
        <div class="profile-stat-card"><i class="fa-solid fa-star"></i><div><h3>{{ p.stats.rating }} / 5</h3><p>Customer Rating</p></div></div>
        <div class="profile-stat-card"><i class="fa-solid fa-calendar-check"></i><div><h3>{{ p.stats.attendance }}%</h3><p>Attendance</p></div></div>
      </section>
      <section class="profile-bottom-grid">
        <div class="profile-card">
          <h2>Skills</h2>
          @for (skill of p.skills; track skill.name) {
            <div class="skill-item">
              <div class="skill-top"><span>{{ skill.name }}</span><strong>{{ skill.level }}%</strong></div>
              <div class="skill-progress"><div [style.width.%]="skill.level"></div></div>
            </div>
          }
        </div>
        <div class="profile-card">
          <h2>Recent Activities</h2>
          @for (activity of p.activities; track $index) {
            <div class="activity-item"><div class="activity-icon"><i class="fa-solid fa-check"></i></div><div><h4>{{ activity.title }}</h4><p>{{ activity.time }}</p></div></div>
          }
        </div>
      </section>
    }
  `,
})
export class ProfilePage {
  private readonly settings = inject(SettingsService);
  protected readonly search = signal('');
  /** Gõ tên nhân viên để xem hồ sơ người đó; để trống thì là hồ sơ của mình. */
  protected readonly profile = computed(() => {
    const query = plain(this.search().trim());
    const found = query ? this.settings.settings()?.members.find((member) => plain(member.name).includes(query) || plain(member.email).includes(query)) : null;
    return found ?? this.settings.profile();
  });
}
