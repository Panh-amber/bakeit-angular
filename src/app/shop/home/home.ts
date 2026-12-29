import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({ selector: 'app-home', imports: [RouterLink], templateUrl: './home.html', styleUrl: './home.css' })
export class HomePage {
  protected readonly slides = [1, 2, 3, 4];
  protected readonly current = signal(0);
  protected readonly kits = [
    { id: 55, image: '/admin/images/bannerkit1.png', alt: 'Bộ kit cookie' },
    { id: 51, image: '/admin/images/bannerkit2.png', alt: 'Bộ kit tiramisu' },
    { id: 53, image: '/admin/images/bannerkit3.png', alt: 'Bộ kit bánh mì' },
  ];
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.autoplay(false));
  }

  protected move(step: number): void {
    this.current.update((index) => (index + step + this.slides.length) % this.slides.length);
  }

  /** Rê chuột vào banner thì tự chuyển ảnh mỗi 2 giây. */
  protected autoplay(on: boolean): void {
    clearInterval(this.timer);
    if (on) this.timer = setInterval(() => this.move(1), 2000);
  }
}
