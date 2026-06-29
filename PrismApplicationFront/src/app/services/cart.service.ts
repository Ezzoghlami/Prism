import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Observable, tap } from 'rxjs';
import {
  CartItemResponse,
  CartResponse,
  OrderResponse,
  PaymentMethod,
  PrismApiService,
} from './prism-api.service';
import { AuthService } from './auth.service';

export interface CartItem {
  id: number;
  productId: number;
  name: string;
  price: number;
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private cartItems: CartItem[] = [];
  private cartSubject = new BehaviorSubject<CartItem[]>([]);
  private isCartOpenSubject = new BehaviorSubject<boolean>(false);
  private hasLoaded = false;

  cartItems$ = this.cartSubject.asObservable();
  isCartOpen$ = this.isCartOpenSubject.asObservable();

  constructor(
    private prismApi: PrismApiService,
    private auth: AuthService
  ) {}

  loadCart(): void {
    if (this.hasLoaded) {
      return;
    }

    const role = this.auth.getNormalizedRole();
    if (role !== 'STUDENT' && role !== 'TEACHER') {
      this.cartItems = [];
      this.cartSubject.next([]);
      this.hasLoaded = true;
      return;
    }

    this.prismApi.getMyCart().subscribe({
      next: (cart: CartResponse) => {
        this.cartItems = (cart.items ?? []).map((item: CartItemResponse) => ({
          id: item.id,
          productId: item.produitId,
          name: item.libelle,
          price: item.prix,
          quantity: item.quantite,
        }));
        this.cartSubject.next([...this.cartItems]);
        this.hasLoaded = true;
      },
      error: () => {
        this.cartItems = [];
        this.cartSubject.next([]);
      },
    });
  }

  addToCart(product: { id: number; name: string; price: number }) {
    this.prismApi.addToCart(product.id, 1).subscribe({
      next: (cart: CartResponse) => {
        this.cartItems = (cart.items ?? []).map((item: CartItemResponse) => ({
          id: item.id,
          productId: item.produitId,
          name: item.libelle,
          price: item.prix,
          quantity: item.quantite,
        }));
        this.cartSubject.next([...this.cartItems]);
        this.openCart();
      },
      error: () => {
        // keep UI stable if backend rejects request
      }
    });
  }

  removeFromCart(itemId: number) {
    this.prismApi.removeCartItem(itemId).subscribe({
      next: () => {
        this.cartItems = this.cartItems.filter(item => item.id !== itemId);
        this.cartSubject.next([...this.cartItems]);
      },
      error: () => {
        // keep UI stable if backend rejects request
      }
    });
  }

  checkout(payload: { tel: string; city: string; adresse: string; paymentMethod: PaymentMethod }): Observable<OrderResponse> {
    return this.prismApi.checkout(payload.tel, payload.city, payload.adresse, payload.paymentMethod).pipe(
      tap((order) => {
        this.cartItems = [];
        this.cartSubject.next([]);
        this.hasLoaded = false;
      })
    );
  }

  clearCart() {
    this.prismApi.clearCart().subscribe({
      next: () => {
        this.cartItems = [];
        this.cartSubject.next([]);
      },
      error: () => {
        // keep UI stable if backend rejects request
      }
    });
  }

  getCartItems() {
    return this.cartItems;
  }

  getTotal() {
    return this.cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  }

  toggleCart() {
    this.isCartOpenSubject.next(!this.isCartOpenSubject.value);
  }

  openCart() {
    this.isCartOpenSubject.next(true);
  }

  closeCart() {
    this.isCartOpenSubject.next(false);
  }
}
