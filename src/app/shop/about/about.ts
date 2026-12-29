import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({ selector: 'app-about', imports: [RouterLink], templateUrl: './about.html', styleUrl: './about.css' })
export class AboutPage {
  /** Câu hỏi đang mở; -1 là đóng hết. */
  protected readonly open = signal(0);
  protected readonly faqs = [
    { question: 'Bake it! có giao hàng toàn quốc không?', answer: 'Có nhé. Bake it! hỗ trợ giao hàng toàn quốc để bạn có thể đặt những nguyên liệu yêu thích một cách dễ dàng, nhanh chóng và an tâm hơn mỗi khi cần chuẩn bị cho một mẻ bánh mới.' },
    { question: 'Nếu tôi chưa từng làm bánh có thể mua ở đây không?', answer: 'Hoàn toàn có thể. Dù bạn mới chạm tay vào chiếc áo bếp lần đầu hay đã có kinh nghiệm lâu năm, đội ngũ của chúng tôi luôn sẵn sàng tư vấn những lựa chọn phù hợp, dễ dùng và rất thân thiện với người mới bắt đầu.' },
    { question: 'Có thể nhận tư vấn công thức riêng không?', answer: 'Được nhé. Bạn có thể gửi cho chúng tôi nhu cầu của mình để được tư vấn chọn nguyên liệu, gợi ý công thức và chia sẻ những mẹo nhỏ giúp bạn làm bánh dễ thành hơn, thơm ngon hơn và đúng ý nhất.' },
    { question: 'Nguyên liệu có được bảo quản lâu dài không?', answer: 'Chắc chắn rồi. Mỗi loại nguyên liệu đều có cách bảo quản riêng, và Bake it! sẽ luôn đồng hành cùng bạn với những lời khuyên đơn giản nhưng rất hữu ích để giữ nguyên vị ngon, độ tươi mới và chất lượng lâu dài hơn.' },
  ];
}
