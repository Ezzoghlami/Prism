import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Observable } from 'rxjs';
import { CartService, CartItem } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { PaymentMethod } from '../../services/prism-api.service';
import { storePortalPrefix } from '../../features/store/utils/store-portal-path';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css']
})
export class CartComponent implements OnInit {
  cartItems$: Observable<CartItem[]>;
  isOpen$: Observable<boolean>;
  total: number = 0;

  checkoutTel = '';
  checkoutCity = '';
  checkoutAdresse = '';
  checkoutPaymentMethod: PaymentMethod = 'STRIPE';
  checkoutError = '';
  checkoutSuccess = '';
  checkoutSubmitting = false;

  constructor(
    private cartService: CartService,
    private router: Router,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: object
  ) {
    this.cartItems$ = this.cartService.cartItems$;
    this.isOpen$ = this.cartService.isCartOpen$;
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.cartService.loadCart();
    }
    this.cartItems$.subscribe(() => {
      this.total = this.cartService.getTotal();
    });
  }

  closeCart() {
    this.cartService.closeCart();
  }

  removeItem(itemId: number) {
    this.cartService.removeFromCart(itemId);
  }

  checkout(): void {
    if (!this.checkoutTel?.trim() || !this.checkoutCity?.trim() || !this.checkoutAdresse?.trim()) {
      this.checkoutError = 'Téléphone, ville et adresse sont obligatoires.';
      this.checkoutSuccess = '';
      return;
    }

    this.checkoutError = '';
    this.checkoutSuccess = '';
    this.checkoutSubmitting = true;

    this.cartService
      .checkout({
        tel: this.checkoutTel.trim(),
        city: this.checkoutCity.trim(),
        adresse: this.checkoutAdresse.trim(),
        paymentMethod: this.checkoutPaymentMethod,
      })
      .subscribe({
        next: (order) => {
          this.checkoutSubmitting = false;
          this.checkoutSuccess = `Commande #${order.id} enregistrée.`;
          this.checkoutTel = '';
          this.checkoutCity = '';
          this.checkoutAdresse = '';
          this.checkoutPaymentMethod = 'STRIPE';
          this.cartService.closeCart();

          const role = this.authService.getNormalizedRole();
          const prefix = storePortalPrefix(role);
          void this.router.navigate([prefix, 'store', 'order-placed', order.id]);
        },
        error: () => {
          this.checkoutSubmitting = false;
          this.checkoutError =
            'La commande a échoué. Vérifiez votre session, le panier et les informations saisies.';
        },
      });
  }
}
