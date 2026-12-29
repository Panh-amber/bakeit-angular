import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { plain } from '../../core/format';
import { CommunityPost } from '../../core/models';
import { AdminToast } from '../admin-api';
import { CONTENT_UI } from './content-ui';

@Component({
  selector: 'admin-community',
  imports: [...CONTENT_UI],
  template: `
    <content-topbar [(search)]="search" />
    <section class="page-header">
      <div><h1>Community Q&A</h1><p>Manage customer questions and bakery answers.</p></div>
      <button type="button" class="primary-btn" [disabled]="!questions().length" (click)="answer(questions()[0])"><i class="fa-solid fa-reply"></i>Answer Question</button>
    </section>
    <section class="content-card team-card">
      <div class="team-header"><div><h2>Community Q&A</h2><p>Click any question to open a popup and read the full Q&A thread.</p></div></div>
      <table class="team-table">
        <thead><tr><th>Customer</th><th>Question</th><th>Replies</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          @for (question of filtered(); track question.PostID) {
            @let replies = repliesOf(question);
            <tr class="clickable-row" (click)="openThread(question)">
              <td><strong>{{ person(question) }}</strong><p class="table-subtext">{{ question.CreatedAt || '-' }}</p></td>
              <td><strong>{{ question.Content.slice(0, 95) }}{{ question.Content.length > 95 ? '...' : '' }}</strong><p class="table-subtext">{{ question.BlogTitle ? 'Blog: ' + question.BlogTitle : 'Community' }}</p></td>
              <td>
                <span class="reply-pill"><i class="fa-regular fa-comments"></i> {{ replies.length }} replies</span>
                <p class="table-subtext">{{ adminCount(replies) }} admin / {{ replies.length - adminCount(replies) }} customer</p>
              </td>
              <td><content-status [status]="question.PostStatus" /></td>
              <td>
                <div class="action-group" (click)="$event.stopPropagation()">
                  <button type="button" class="icon-action-btn" title="View" (click)="openThread(question)"><i class="fa-regular fa-eye"></i><span>View</span></button>
                  <button type="button" class="icon-action-btn" title="Answer" (click)="answer(question)"><i class="fa-regular fa-comment-dots"></i><span>Answer</span></button>
                  <button type="button" class="icon-action-btn danger-action" title="Delete" (click)="remove(question)"><i class="fa-regular fa-trash-can"></i><span>Delete</span></button>
                </div>
              </td>
            </tr>
          } @empty { <tr class="placeholder-row" adminEmpty [state]="state()" [span]="5" noun="Q&A threads"></tr> }
        </tbody>
      </table>
    </section>

    @if (selected(); as question) {
      @if (answering()) {
        <content-modal heading="Answer Customer Question" (closed)="selected.set(null)">
          <form id="answerForm" class="content-form" (ngSubmit)="submit(question)">
            <div class="form-row">
              <label for="question">Question</label>
              <select id="question" name="question" [ngModel]="question" (ngModelChange)="selected.set($event)">
                @for (item of questions(); track item.PostID) { <option [ngValue]="item">#{{ item.PostID }} - {{ item.Content.slice(0, 70) }}</option> }
              </select>
            </div>
            <div class="question-preview"><strong>Customer question:</strong><p>{{ question.Content }}</p></div>
            <div class="form-row"><label for="answer">Your answer</label><textarea id="answer" name="answer" rows="6" [(ngModel)]="answerText" required placeholder="Write a helpful answer for the customer..."></textarea></div>
          </form>
          <ng-container footer>
            <button type="button" class="secondary-btn" (click)="selected.set(null)">Cancel</button>
            <button type="submit" class="primary-btn" form="answerForm" [disabled]="busy() || !answerText().trim()">Submit Answer</button>
          </ng-container>
        </content-modal>
      } @else {
        <content-modal heading="Q&A Thread Details" (closed)="selected.set(null)">
          <div class="qa-thread">
            <div class="qa-message question-message">
              <div class="qa-avatar"><i class="fa-regular fa-user"></i></div>
              <div>
                <div class="qa-author">{{ person(question) }} <span>asked on {{ question.CreatedAt || '-' }}</span></div>
                @if (question.BlogTitle) { <p class="table-subtext">Blog: {{ question.BlogTitle }}</p> }
                <p>{{ question.Content }}</p>
              </div>
            </div>
            @for (reply of repliesOf(question); track reply.PostID) {
              <div class="qa-message" [class.admin-message]="reply.AdminID" [class.customer-message]="!reply.AdminID">
                <div class="qa-avatar"><i [class]="reply.AdminID ? 'fa-solid fa-user-shield' : 'fa-regular fa-user'"></i></div>
                <div><div class="qa-author">{{ person(reply) }} <span>replied on {{ reply.CreatedAt || '-' }}</span></div><p>{{ reply.Content }}</p></div>
              </div>
            } @empty {
              <div class="empty-replies">No answers yet. Click Answer to reply to this customer.</div>
            }
          </div>
          <ng-container footer>
            <button type="button" class="secondary-btn" (click)="selected.set(null)">Close</button>
            <button type="button" class="primary-btn" (click)="answer(question)">Answer Question</button>
          </ng-container>
        </content-modal>
      }
    }
  `,
})
export class CommunityPage {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(AdminToast);
  private readonly posts = signal<CommunityPost[]>([]);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly search = signal('');
  protected readonly selected = signal<CommunityPost | null>(null);
  protected readonly answering = signal(false);
  protected readonly answerText = signal('');
  protected readonly busy = signal(false);

  /** Câu hỏi mới nhất lên đầu. */
  protected readonly questions = computed(() => this.posts().filter((post) => !post.ParentPostID).sort((a, b) => b.PostID - a.PostID));
  protected readonly filtered = computed(() => {
    const query = plain(this.search().trim());
    return this.questions().filter((question) =>
      [this.person(question), question.Content, question.BlogTitle, ...this.repliesOf(question).map((reply) => reply.Content)].some((text) => plain(text).includes(query)),
    );
  });

  constructor() {
    this.http.get<CommunityPost[]>('/api/community-posts').subscribe({
      next: (posts) => {
        this.posts.set(posts);
        this.state.set('ready');
      },
      error: () => this.state.set('error'),
    });
  }

  protected repliesOf(question: CommunityPost): CommunityPost[] {
    return this.posts().filter((post) => post.ParentPostID === question.PostID);
  }

  protected adminCount(replies: CommunityPost[]): number {
    return replies.filter((reply) => reply.AdminID).length;
  }

  protected person(post: CommunityPost): string {
    if (post.AdminID) return `Admin #${post.AdminID}`;
    return post.CustomerName || (post.CustomerID ? `Customer #${post.CustomerID}` : 'Customer');
  }

  protected openThread(question: CommunityPost): void {
    this.answering.set(false);
    this.selected.set(question);
  }

  protected answer(question: CommunityPost): void {
    this.answerText.set('');
    this.answering.set(true);
    this.selected.set(question);
  }

  protected async submit(question: CommunityPost): Promise<void> {
    const Content = this.answerText().trim();
    if (!Content || this.busy()) return;
    this.busy.set(true);
    try {
      const reply = await firstValueFrom(this.http.post<CommunityPost>(`/api/community-posts/${question.PostID}/replies`, { Content, AdminID: 1 }));
      this.posts.update((posts) => [...posts, reply]);
      this.selected.set(null);
      this.toast.show('Answer submitted successfully.');
    } catch (error) {
      this.toast.error(error);
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(question: CommunityPost): Promise<void> {
    if (!confirm('Delete this question and its replies?')) return;
    try {
      await firstValueFrom(this.http.delete(`/api/community-posts/${question.PostID}`));
      this.posts.update((posts) => posts.filter((post) => post.PostID !== question.PostID && post.ParentPostID !== question.PostID));
      this.toast.show('Item deleted.');
    } catch (error) {
      this.toast.error(error);
    }
  }
}
