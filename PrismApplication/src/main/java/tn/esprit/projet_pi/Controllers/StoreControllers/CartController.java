package tn.esprit.projet_pi.Controllers.StoreControllers;

import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.StoreDto.cart.AddToCartRequest;
import tn.esprit.projet_pi.DTO.StoreDto.cart.CartResponse;
import tn.esprit.projet_pi.DTO.StoreDto.cart.UpdateCartItemRequest;
import tn.esprit.projet_pi.DTO.StoreDto.order.CheckoutRequest;
import tn.esprit.projet_pi.DTO.StoreDto.order.OrderResponse;
import tn.esprit.projet_pi.Services.StoreServices.CartService;

@RestController
@RequestMapping("/api/carts")
@CrossOrigin("*")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping("/me")
    public CartResponse myCart() {
        return cartService.getMyCart();
    }

    @PostMapping("/items")
    public CartResponse add(@RequestBody AddToCartRequest req) {
        return cartService.addItem(req);
    }

    @PutMapping("/items/{itemId}")
    public CartResponse update(@PathVariable Integer itemId, @RequestBody UpdateCartItemRequest req) {
        return cartService.updateItem(itemId, req);
    }

    @DeleteMapping("/items/{itemId}")
    public void delete(@PathVariable Integer itemId) {
        cartService.deleteItem(itemId);
    }

    @DeleteMapping("/clear")
    public void clear() {
        cartService.clear();
    }

    @PostMapping("/checkout")
    public OrderResponse checkout(@RequestBody CheckoutRequest req) {
        return cartService.checkout(req);
    }
}
