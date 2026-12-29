import { HttpClient } from '@angular/common/http';
import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AccountService, errorMessage } from '../../core/account.service';
import { CartService } from '../../core/cart.service';
import { assetUrl } from '../../core/format';
import { ImageFallback } from '../../core/image-fallback.directive';
import { BlogPost, CommunityPost } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { BlogService, postDate } from './blog.service';

@Component({
  selector: 'app-blog-detail',
  imports: [FormsModule, RouterLink, ImageFallback],
  templateUrl: './blog-detail.html',
  styleUrl: './blog.css',
})
export class BlogDetailPage {
  readonly id = input.required<string>();
  private readonly http = inject(HttpClient);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly account = inject(AccountService).account;
  protected readonly blog = inject(BlogService);
  protected readonly assetUrl = assetUrl;
  protected readonly date = postDate;

  protected readonly post = computed(() => this.blog.posts().find((post) => post.BlogID === Number(this.id())));

  private readonly buyable = computed(() => [...new Set((this.post()?.ingredients ?? []).flatMap((item) => (item.productId ? [item.productId] : [])))]);
  protected readonly picked = linkedSignal<string, ReadonlySet<number>>({ source: this.id, computation: () => new Set() });
  protected readonly allPicked = computed(() => this.buyable().length > 0 && this.picked().size === this.buyable().length);
  protected readonly added = signal(false);

  private readonly community = signal<CommunityPost[]>([]);
  protected readonly threads = computed(() =>
    this.community()
      .filter((post) => Number(post.BlogID) === Number(this.id()) && !post.ParentPostID)
      .map((question) => ({ question, replies: this.community().filter((reply) => reply.ParentPostID === question.PostID) })),
  );
  protected readonly comment = signal('');
  protected readonly sending = signal(false);

  constructor() {
    const title = inject(Title);
    this.blog.load();
    this.http.get<CommunityPost[]>('/api/community-posts').subscribe({ next: (posts) => this.community.set(posts), error: () => undefined });
    effect(() => {
      const post = this.post();
      if (post) title.setTitle(`${post.Title} - Bake it!`);
    });
  }

  protected pick(id: number, checked: boolean): void {
    const next = new Set(this.picked());
    if (checked) next.add(id);
    else next.delete(id);
    this.picked.set(next);
  }

  protected pickAll(checked: boolean): void {
    this.picked.set(new Set(checked ? this.buyable() : []));
  }

  protected addToCart(): void {
    const ids = [...this.picked()];
    if (!ids.length) {
      this.toast.show('Vui lòng tick chọn ít nhất 1 nguyên liệu để thêm vào giỏ nhé!');
      return;
    }
    ids.forEach((id) => this.cart.add(id));
    this.toast.show(`Đã thêm ${ids.length} nguyên liệu vào giỏ! 🛒`);
    this.added.set(true);
    setTimeout(() => this.added.set(false), 2000);
  }

  protected async send(post: BlogPost): Promise<void> {
    const Content = this.comment().trim();
    if (!Content || this.sending()) return;
    const account = this.account();
    this.sending.set(true);
    try {
      const saved = await firstValueFrom(
        this.http.post<CommunityPost>('/api/community-posts', {
          BlogID: post.BlogID,
          BlogTitle: post.Title,
          Content,
          CustomerID: account?.CustomerID,
          CustomerName: account?.FullName ?? 'Bạn',
          CustomerEmail: account?.Email,
        }),
      );
      this.community.update((posts) => [...posts, saved]);
      this.comment.set('');
      this.toast.show('Bình luận của bạn đã được gửi!');
    } catch (error) {
      this.toast.show(errorMessage(error, 'Không gửi được bình luận. Vui lòng thử lại.'));
    } finally {
      this.sending.set(false);
    }
  }
}
