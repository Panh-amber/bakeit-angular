import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { backgroundImage } from '../../core/format';
import { BlogService, postDate } from './blog.service';

@Component({
  selector: 'app-blog-list',
  imports: [RouterLink],
  styleUrl: './blog.css',
  template: `
    <div class="container">
      <div style="margin-bottom: 30px; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1)">
        <img src="/images/blog-banner.png" alt="Banner Công thức" style="width: 100%; height: auto; display: block" />
      </div>
      <div class="recipes-grid">
        @for (post of blog.posts(); track post.BlogID) {
          <a class="recipe-card" [routerLink]="['/blog', post.BlogID]">
            <div class="recipe-card-img" [style.background-image]="background(post.ImageURL)"></div>
            <div class="recipe-card-body">
              <h3 class="recipe-card-title">{{ post.Title }}</h3>
              <p class="recipe-card-desc">{{ post.Content }}</p>
              <div class="recipe-card-meta">📝 Bởi {{ post.author || 'Bake it! Team' }} | 📅 {{ date(post) }}</div>
            </div>
          </a>
        } @empty {
          <p>{{ blog.state() === 'error' ? 'Không tải được bài viết. Vui lòng kiểm tra máy chủ API rồi tải lại trang.' : 'Đang cập nhật công thức mới...' }}</p>
        }
      </div>
    </div>
  `,
})
export class BlogListPage {
  protected readonly blog = inject(BlogService);
  protected readonly background = backgroundImage;
  protected readonly date = postDate;

  constructor() {
    this.blog.load();
  }
}
