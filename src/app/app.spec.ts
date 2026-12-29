import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CartService } from './core/cart.service';
import { plain, price } from './core/format';
import { Product } from './core/models';
import { findCoupon } from './shop/checkout/coupon';

const PRODUCTS: Product[] = [
  { id: 1, title: 'Bơ lạt', category: 'Nguyên liệu làm bánh', price: 50000, img_path: '' },
  { id: 2, title: 'Phới lồng', category: 'Dụng cụ làm bánh', price: 30000, img_path: '' },
];

/** Node 25+ có sẵn biến localStorage rỗng che mất bản của jsdom, nên test dùng bản trong bộ nhớ. */
function memoryStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  const data = new Map<string, string>();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value), removeItem: (key) => void data.delete(key) };
}

describe('CartService', () => {
  let cart: CartService;

  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
    vi.stubGlobal('sessionStorage', memoryStorage());
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    cart = TestBed.inject(CartService);
    TestBed.inject(HttpTestingController).expectOne('/api/data/Products').flush(PRODUCTS);
  });

  it('cộng dồn số lượng và tính tổng các dòng được chọn', () => {
    cart.add(1, 2);
    cart.add(1);
    cart.add(2);
    expect(cart.count()).toBe(4);
    expect(cart.selectedTotal()).toBe(180000);
    cart.toggle(1, false);
    expect(cart.selectedTotal()).toBe(30000);
  });

  it('không cho số lượng nhỏ hơn 1 và xóa được sản phẩm', () => {
    cart.add(1);
    cart.setQty(1, 0);
    expect(cart.lines()[0].qty).toBe(1);
    cart.remove(1);
    expect(cart.lines()).toEqual([]);
    expect(JSON.parse(localStorage.getItem('BAKEIT_CART')!)).toEqual([]);
  });
});

describe('Mã giảm giá', () => {
  it('BAKEIT10 giảm 10%, GIAM50K không giảm quá giá trị đơn', () => {
    expect(findCoupon(' bakeit10 ')?.discount(200000)).toBe(20000);
    expect(findCoupon('GIAM50K')?.discount(200000)).toBe(50000);
    expect(findCoupon('GIAM50K')?.discount(30000)).toBe(30000);
    expect(findCoupon('SAI')).toBeUndefined();
  });
});

describe('Định dạng', () => {
  it('bỏ dấu tiếng Việt và hiển thị giá', () => {
    expect(plain('Đường Bơ')).toBe('duong bo');
    expect(price(350000)).toBe('350.000đ');
  });
});
