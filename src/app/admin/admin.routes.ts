import { Routes } from '@angular/router';
import { AdminLayout } from './admin-layout';
import { AdminLogin } from './admin-login';
import { AdminRoot } from './admin-root';
import { adminGuard } from './admin-session';
import { ADMINISTRATORS, BATCHES, CARTS, CART_ITEMS } from './shared/entities';

const entityPage = () => import('./shared/entity-page').then((m) => m.EntityPage);

export const adminRoutes: Routes = [
  {
    path: '',
    component: AdminRoot,
    children: [
      { path: 'login', component: AdminLogin, title: 'Admin Login | Bake it!' },
      {
        path: '',
        component: AdminLayout,
        canActivate: [adminGuard],
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
          { path: 'dashboard', title: 'Dashboard | Bake it! Admin', loadComponent: () => import('./dashboard/dashboard').then((m) => m.DashboardPage) },
          { path: 'products', title: 'Products | Bake it! Admin', loadComponent: () => import('./product/product-list').then((m) => m.ProductListPage) },
          { path: 'products/categories', title: 'Categories | Bake it! Admin', loadComponent: () => import('./product/categories').then((m) => m.CategoriesPage) },
          { path: 'products/attributes', title: 'Attributes | Bake it! Admin', loadComponent: () => import('./product/attributes').then((m) => m.AttributesPage) },
          { path: 'products/prices', title: 'Prices | Bake it! Admin', loadComponent: () => import('./product/prices').then((m) => m.PricesPage) },
          { path: 'products/batches', title: 'Batches | Bake it! Admin', data: { entity: BATCHES }, loadComponent: entityPage },
          { path: 'products/inventory', title: 'Inventory | Bake it! Admin', loadComponent: () => import('./product/inventory').then((m) => m.InventoryPage) },
          { path: 'orders', title: 'Orders | Bake it! Admin', loadComponent: () => import('./order/order-list').then((m) => m.OrderListPage) },
          { path: 'orders/tracking', title: 'Tracking | Bake it! Admin', loadComponent: () => import('./order/order-tracking').then((m) => m.OrderTrackingPage) },
          { path: 'orders/returns', title: 'Returns & Refunds | Bake it! Admin', loadComponent: () => import('./order/returns').then((m) => m.ReturnsPage) },
          { path: 'orders/payments', title: 'Payment Review | Bake it! Admin', loadComponent: () => import('./order/payments').then((m) => m.PaymentsPage) },
          { path: 'customers', title: 'Customers | Bake it! Admin', loadComponent: () => import('./customer/customers').then((m) => m.CustomersPage) },
          { path: 'customers/support', title: 'Support Requests | Bake it! Admin', loadComponent: () => import('./customer/support-requests').then((m) => m.SupportRequestsPage) },
          { path: 'customers/carts', title: 'Carts | Bake it! Admin', data: { entity: CARTS }, loadComponent: entityPage },
          { path: 'customers/cart-items', title: 'Cart Items | Bake it! Admin', data: { entity: CART_ITEMS }, loadComponent: entityPage },
          { path: 'blog', title: 'Blog | Bake it! Admin', loadComponent: () => import('./content/blogs').then((m) => m.BlogsPage) },
          { path: 'banners', title: 'Banners | Bake it! Admin', loadComponent: () => import('./content/banners').then((m) => m.BannersPage) },
          { path: 'campaigns', title: 'Campaigns | Bake it! Admin', loadComponent: () => import('./content/campaigns').then((m) => m.CampaignsPage) },
          { path: 'reviews', title: 'Reviews | Bake it! Admin', loadComponent: () => import('./content/reviews').then((m) => m.ReviewsPage) },
          { path: 'community', title: 'Community Q&A | Bake it! Admin', loadComponent: () => import('./content/community').then((m) => m.CommunityPage) },
          { path: 'settings', title: 'System Settings | Bake it! Admin', loadComponent: () => import('./system/system-settings').then((m) => m.SystemSettingsPage) },
          { path: 'profile', title: 'My Profile | Bake it! Admin', loadComponent: () => import('./system/profile').then((m) => m.ProfilePage) },
          { path: 'administrators', title: 'Administrators | Bake it! Admin', data: { entity: ADMINISTRATORS }, loadComponent: entityPage },
        ],
      },
    ],
  },
];
