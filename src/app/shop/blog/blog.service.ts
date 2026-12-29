import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { BlogPost } from '../../core/models';

@Injectable({ providedIn: 'root' })
export class BlogService {
  private readonly http = inject(HttpClient);
  private readonly all = signal<BlogPost[]>([]);
  readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  /** Chỉ hiện bài đã xuất bản; bài Draft/Hidden chỉ thấy trong trang admin. */
  readonly posts = computed(() => this.all().filter((post) => post.PostStatus === 'Published'));

  load(): void {
    this.http.get<BlogPost[]>('/api/data/BlogPost').subscribe({
      next: (posts) => {
        this.all.set(posts);
        this.state.set('ready');
      },
      error: () => this.state.set('error'),
    });
  }
}

/** Bài viết tạo từ trang admin không có sẵn ngày dạng chữ, lấy từ CreatedAt. */
export function postDate(post: BlogPost): string {
  return post.date || post.CreatedAt.slice(0, 10).split('-').reverse().join('/');
}
