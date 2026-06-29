package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.DTO.StoreDto.cart.AddToCartRequest;
import tn.esprit.projet_pi.DTO.StoreDto.cart.CartResponse;
import tn.esprit.projet_pi.DTO.StoreDto.cart.UpdateCartItemRequest;
import tn.esprit.projet_pi.DTO.StoreDto.order.CheckoutRequest;
import tn.esprit.projet_pi.DTO.StoreDto.order.OrderResponse;

public interface CartService {
    CartResponse getMyCart();
    CartResponse addItem(AddToCartRequest req);
    CartResponse updateItem(Integer itemId, UpdateCartItemRequest req);
    void deleteItem(Integer itemId);
    void clear();
    OrderResponse checkout(CheckoutRequest req);
}
