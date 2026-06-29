import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { PrismApiService } from '../../../services/prism-api.service';
import { AuthService } from '../../../services/auth.service';
import { storePortalPrefix } from '../utils/store-portal-path';

@Component({
  selector: 'app-store-stripe-return',
  templateUrl: './store-stripe-return.component.html',
  styleUrls: ['./store-stripe-return.component.css'],
})
export class StoreStripeReturnComponent implements OnInit {
  paymentMessage = '';
  paymentError = '';
  mode: 'success' | 'cancel' = 'success';
  ordersLink: string[] = ['/student', 'store', 'orders'];
  marketplaceLink: string[] = ['/student', 'store'];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private prismApi: PrismApiService,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const prefix = storePortalPrefix(this.authService.getNormalizedRole());
    this.ordersLink = [prefix, 'store', 'orders'];
    this.marketplaceLink = [prefix, 'store'];
    const url = this.router.url;
    this.mode = url.includes('checkout/cancel') ? 'cancel' : 'success';

    if (this.mode === 'cancel') {
      this.paymentError = 'Stripe payment was cancelled.';
      return;
    }

    const sessionId = this.route.snapshot.queryParamMap.get('session_id');
    if (sessionId) {
      this.confirmStripeSession(sessionId);
    } else {
      this.paymentMessage = 'Returned from Stripe. If you just paid, your purchases will appear shortly in My Purchases.';
    }
  }

  private confirmStripeSession(sessionId: string): void {
    this.prismApi.confirmStripe({ sessionId }).subscribe({
      next: () => {
        this.paymentMessage = 'Stripe payment confirmed.';
      },
      error: (err: { error?: { message?: string; error?: string } }) => {
        this.paymentError =
          err?.error?.message ?? err?.error?.error ?? 'Payment confirmation failed.';
      },
    });
  }
}
