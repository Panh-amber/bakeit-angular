export function vnd(value: number | null | undefined, compact = false): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function shortDate(value: string | null | undefined, withTime = false): string {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  } as Intl.DateTimeFormatOptions).format(date);
}

/** "2026-07-15 09:00:00" – cùng định dạng với các dataset nội dung. */
export function nowString(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Bỏ dấu tiếng Việt để tìm kiếm "bo lat" vẫn ra "Bơ lạt". */
export function plain(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** Đường dẫn ảnh trong dataset ("assets/...") thành đường dẫn tuyệt đối; URL và data URI giữ nguyên. */
export function assetUrl(src: string | null | undefined): string {
  if (!src) return '/images/placeholder.svg';
  return /^(https?:|data:|\/)/.test(src) ? src : `/${src}`;
}

/** Giá trên trang khách: "350.000đ". */
export function price(value: number | null | undefined): string {
  return `${Number(value || 0).toLocaleString('vi-VN')}đ`;
}

/** Ảnh nền của thẻ sản phẩm; nếu file ảnh thiếu thì ảnh mặc định ở lớp dưới hiện ra. */
export function backgroundImage(src: string | null | undefined): string {
  const url = assetUrl(src).replace(/["\\\n]/g, encodeURIComponent);
  return `url("${url}"), url("/images/placeholder.svg")`;
}
