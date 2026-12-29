import { Product } from '../../core/models';

export interface ProductReview {
  name: string;
  date: string;
  rating: number;
  text: string;
}

const NAMES = ['Minh Anh', 'Gia Hân', 'Tuấn Kiệt', 'Bảo Ngọc', 'Lan Chi', 'Đức Anh', 'Thanh Mai', 'Quốc Huy', 'Hà My', 'Phương Anh', 'Khánh Linh', 'Gia Bảo'];
const DATES = ['08/07/2026', '05/07/2026', '29/06/2026', '24/06/2026', '18/06/2026', '12/06/2026', '06/06/2026', '31/05/2026'];
const DEFAULT = [
  'Sản phẩm đúng mô tả, đóng gói kỹ và dùng tốt.',
  'Mình đã dùng thử, chất lượng ổn và phù hợp với nhu cầu làm bánh.',
  'Hàng nhận được sạch đẹp, giao nhanh hơn dự kiến.',
  'Trải nghiệm mua hàng tốt, sẽ cân nhắc mua lại.',
];
const TEMPLATES: Record<string, string[]> = {
  'Nguyên liệu làm bánh': [
    'Mùi vị tự nhiên, dùng lên bánh rất ổn. Đóng gói kín nên bảo quản cũng yên tâm.',
    'Nguyên liệu còn mới, định lượng đúng như mô tả. Mình làm thử mẻ đầu đã thấy khác hẳn.',
    'Hàng sạch, không bị vón hay ẩm. Phù hợp để làm bánh tại nhà.',
    'Chất lượng ổn trong tầm giá, shop gói kỹ nên nhận hàng nguyên vẹn.',
  ],
  'Dụng cụ làm bánh': [
    'Dụng cụ cầm chắc tay, dùng thử vài lần thấy tiện và dễ vệ sinh.',
    'Kích thước đúng mô tả, hoàn thiện khá gọn. Rất hợp cho bếp gia đình.',
    'Sản phẩm chắc chắn hơn mình nghĩ, thao tác khi làm bánh nhanh hơn nhiều.',
    'Giao đúng mẫu, dùng ổn. Mình thích nhất là phần chất liệu dễ lau rửa.',
  ],
  'Set nguyên liệu': [
    'Set chuẩn bị khá đầy đủ, rất tiện cho người mới làm bánh lần đầu.',
    'Nguyên liệu trong set được chia hợp lý, làm theo công thức không bị thiếu món quan trọng.',
    'Mình mua để làm cuối tuần, set gọn gàng và tiết kiệm thời gian đi tìm từng món.',
    'Combo đáng tiền, các phần bên trong được đóng riêng nên nhìn rất sạch sẽ.',
  ],
  'Công thức làm bánh': [
    'Công thức dễ theo dõi, nguyên liệu gợi ý rõ ràng nên làm thử khá tự tin.',
    'Các bước hướng dẫn dễ hiểu, thành phẩm gần giống hình minh họa.',
    'Rất hợp cho người mới vì phần chuẩn bị nguyên liệu được liệt kê rõ.',
    'Mình làm theo một lần là ra thành phẩm ổn, sẽ thử thêm công thức khác.',
  ],
};

/** Đánh giá minh họa, sinh từ mã sản phẩm như bản gốc (không phải đánh giá thật). */
export function sampleReviews(product: Product): ProductReview[] {
  const templates = TEMPLATES[product.category] ?? DEFAULT;
  return Array.from({ length: 2 + (product.id % 3) }, (_, index) => {
    const seed = product.id + index;
    return {
      name: NAMES[seed % NAMES.length],
      date: DATES[(product.id + index * 2) % DATES.length],
      rating: seed % 7 === 0 ? 4 : seed % 11 === 0 ? 3 : 5,
      text: templates[seed % templates.length],
    };
  });
}

export function stars(rating: number): string {
  return '★'.repeat(rating) + '☆'.repeat(5 - rating);
}
