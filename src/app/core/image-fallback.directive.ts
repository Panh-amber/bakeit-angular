import { Directive, ElementRef, inject } from '@angular/core';

/** Ảnh lỗi hoặc chưa có trong thư mục assets thì thay bằng ảnh mặc định. */
@Directive({ selector: 'img[appFallback]', host: { '(error)': 'useFallback()' } })
export class ImageFallback {
  private readonly img = inject<ElementRef<HTMLImageElement>>(ElementRef).nativeElement;

  protected useFallback(): void {
    const fallback = '/images/placeholder.svg';
    if (!this.img.src.endsWith(fallback)) this.img.src = fallback;
  }
}
