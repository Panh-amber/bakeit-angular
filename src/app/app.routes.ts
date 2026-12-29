import { Routes } from '@angular/router';
import { ShopLayout } from './shop/layout/shop-layout';

export const routes: Routes = [
  { path: 'admin', loadChildren: () => import('./admin/admin.routes').then((m) => m.adminRoutes) },
  {
    path: '',
    component: ShopLayout,
    children: [
      { path: '', pathMatch: 'full', title: 'Bake it! – Nguyên liệu và dụng cụ làm bánh', loadComponent: () => import('./shop/home/home').then((m) => m.HomePage) },
      { path: 'about', title: 'Về chúng tôi - Bake it!', loadComponent: () => import('./shop/about/about').then((m) => m.AboutPage) },
      { path: 'products', title: 'Danh sách sản phẩm - Bake it!', loadComponent: () => import('./shop/products/product-list').then((m) => m.ProductListPage) },
      { path: 'products/:id', title: 'Chi tiết sản phẩm - Bake it!', loadComponent: () => import('./shop/products/product-detail').then((m) => m.ProductDetailPage) },
      { path: 'cart', title: 'Giỏ hàng - Bake it!', data: { sansHeader: true }, loadComponent: () => import('./shop/cart/cart').then((m) => m.CartPage) },
      { path: 'checkout', title: 'Thanh toán - Bake it!', data: { sansHeader: true }, loadComponent: () => import('./shop/checkout/checkout').then((m) => m.CheckoutPage) },
      { path: 'blog', title: 'Blog công thức - Bake it!', loadComponent: () => import('./shop/blog/blog-list').then((m) => m.BlogListPage) },
      { path: 'blog/:id', title: 'Công thức - Bake it!', loadComponent: () => import('./shop/blog/blog-detail').then((m) => m.BlogDetailPage) },
      { path: 'login', title: 'Đăng nhập - Bake it!', data: { sansHeader: true }, loadComponent: () => import('./shop/login/login').then((m) => m.LoginPage) },
      { path: 'account', title: 'Tài khoản - Bake it!', loadComponent: () => import('./shop/account/account').then((m) => m.AccountPage) },
      { path: 'support', title: 'Cần hỗ trợ - Bake it!', loadComponent: () => import('./shop/support/support-form').then((m) => m.SupportFormPage) },
      { path: 'support/returns', title: 'Chính sách đổi trả - Bake it!', loadComponent: () => import('./shop/support/returns-policy').then((m) => m.ReturnsPolicyPage) },
      { path: 'support/shipping', title: 'Giao hàng & Thanh toán - Bake it!', loadComponent: () => import('./shop/support/shipping-policy').then((m) => m.ShippingPolicyPage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
