import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AdminSession } from '../admin/admin-session';
import { AccountService } from './account.service';

/** Gắn token đăng nhập (admin hoặc khách hàng) vào các request /api. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);

  const router = inject(Router);
  const adminSession = inject(AdminSession);
  const account = inject(AccountService);
  const inAdmin = router.url.startsWith('/admin') || location.pathname.startsWith('/admin');
  const token = inAdmin ? adminSession.session()?.token : account.account()?.token;
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      // Phiên admin hết hạn (ví dụ server vừa khởi động lại): quay về trang đăng nhập
      if (error.status === 401 && inAdmin && !req.url.endsWith('/login')) {
        adminSession.expire(router.url);
      }
      return throwError(() => error);
    }),
  );
};
