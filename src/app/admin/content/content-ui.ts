import { Component, computed, inject, input, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { assetUrl } from '../../core/format';
import { AdminToast } from '../admin-api';
import { ContentModal, ContentTopbar, EmptyRow, Pager } from '../shared/ui';

@Component({
  selector: 'content-image',
  host: { style: 'display: contents' },
  template: `
    @if (src() && !broken()) { <img class="content-thumb" [src]="url()" [alt]="alt()" (error)="broken.set(true)" /> }
    @else { <div class="image-placeholder"><i class="fa-regular fa-image"></i><span>No image</span></div> }
  `,
})
export class ContentImage {
  readonly src = input<string | null | undefined>('');
  readonly alt = input('');
  protected readonly url = computed(() => assetUrl(this.src()));
  protected readonly broken = linkedSignal({ source: this.src, computation: () => false });
}

@Component({
  selector: 'content-status',
  host: { style: 'display: contents' },
  template: `<span class="member-status {{ css() }}">{{ status() || 'Unknown' }}</span>`,
})
export class ContentStatus {
  readonly status = input('');
  protected readonly css = computed(() => {
    const status = this.status().toLowerCase();
    if (['active', 'published', 'approved', 'answered'].includes(status)) return 'online';
    return ['hidden', 'rejected', 'banned', 'expired'].includes(status) ? 'banned' : 'offline';
  });
}

@Component({
  selector: 'content-stars',
  host: { style: 'display: contents' },
  template: `
    <span class="star-rating" [attr.aria-label]="rating() + '/5'">
      @for (star of [1, 2, 3, 4, 5]; track star) { <i class="fa-solid fa-star" [class.star-filled]="star <= rating()" [class.star-empty]="star > rating()"></i> }
    </span>
  `,
})
export class ContentStars {
  readonly rating = input(0);
}

/** Nút chọn ảnh từ máy (lưu dạng data URI) hoặc dán đường dẫn ảnh. */
@Component({
  selector: 'content-image-field',
  imports: [FormsModule],
  host: { style: 'display: contents' },
  template: `
    <div class="form-row">
      <label>{{ label() }}</label>
      <div class="image-upload-box">
        <div class="image-upload-preview">
          @if (value()) { <img [src]="preview()" alt="Preview" /> }
          @else { <div class="image-upload-placeholder"><i class="fa-regular fa-image"></i><span>No image selected</span></div> }
        </div>
        <div class="image-upload-controls">
          <label class="upload-btn"><i class="fa-solid fa-upload"></i> Choose file to upload<input type="file" accept="image/*" style="display: none" (change)="pick($event)" /></label>
          <span class="upload-or">Or paste an image URL</span>
          <input type="text" [(ngModel)]="value" [ngModelOptions]="{ standalone: true }" placeholder="assets/images/... or https://..." />
        </div>
      </div>
    </div>
  `,
})
export class ImageField {
  private readonly toast = inject(AdminToast);
  readonly label = input('Image');
  readonly value = model<string>('');
  protected readonly preview = computed(() => assetUrl(this.value()));

  protected pick(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.toast.show('Please choose an image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => this.value.set(String(reader.result));
    reader.onerror = () => this.toast.show('Could not read that file. Please try another image.');
    reader.readAsDataURL(file);
  }
}

export const CONTENT_UI = [FormsModule, ContentTopbar, ContentModal, EmptyRow, Pager, ContentImage, ContentStatus, ContentStars, ImageField] as const;
