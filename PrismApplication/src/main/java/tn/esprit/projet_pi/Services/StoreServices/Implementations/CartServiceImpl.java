package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import jakarta.transaction.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.StoreDto.cart.AddToCartRequest;
import tn.esprit.projet_pi.DTO.StoreDto.cart.CartItemResponse;
import tn.esprit.projet_pi.DTO.StoreDto.cart.CartResponse;
import tn.esprit.projet_pi.DTO.StoreDto.cart.UpdateCartItemRequest;
import tn.esprit.projet_pi.DTO.StoreDto.order.CheckoutRequest;
import tn.esprit.projet_pi.DTO.StoreDto.order.OrderItemResponse;
import tn.esprit.projet_pi.DTO.StoreDto.order.OrderResponse;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.*;
import tn.esprit.projet_pi.Enums.StoreEnums.CartStatus;
import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;
import tn.esprit.projet_pi.Enums.StoreEnums.ProductStockStatus;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.*;
import tn.esprit.projet_pi.Services.StoreServices.CartService;
import tn.esprit.projet_pi.Services.StoreServices.StoreNotificationService;

import java.util.List;

@Service
public class CartServiceImpl implements CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProduitRepository produitRepository;
    private final CommandeRepository commandeRepository;
    private final OrderItemRepository orderItemRepository;
    private final StoreSecurityService storeSecurityService;
    private final UserRepository userRepository;
    private final StoreNotificationService storeNotificationService;

    public CartServiceImpl(CartRepository cartRepository,
                           CartItemRepository cartItemRepository,
                           ProduitRepository produitRepository,
                           CommandeRepository commandeRepository,
                           OrderItemRepository orderItemRepository,
                           StoreSecurityService storeSecurityService,
                           UserRepository userRepository,
                           StoreNotificationService storeNotificationService) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.produitRepository = produitRepository;
        this.commandeRepository = commandeRepository;
        this.orderItemRepository = orderItemRepository;
        this.storeSecurityService = storeSecurityService;
        this.userRepository = userRepository;
        this.storeNotificationService = storeNotificationService;
    }

    @Override
    @Transactional
    public CartResponse getMyCart() {
        User user = storeSecurityService.currentUser();
        Cart cart = getOrCreateActiveCart(user);
        return toCartResponse(cart);
    }

    @Override
    @Transactional
    public CartResponse addItem(AddToCartRequest req) {
        validateAddRequest(req);
        User user = storeSecurityService.currentUser();
        Cart cart = getOrCreateActiveCart(user);

        Produit produit = produitRepository.findById(req.produitId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));

        if (produit.getStock() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product out of stock");
        }

        CartItem item = cartItemRepository.findByCartIdAndProduitId(cart.getId(), produit.getId())
                .orElse(null);

        int requestedQty = req.quantite();
        if (requestedQty > produit.getStock()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity exceeds stock");
        }

        if (item == null) {
            item = CartItem.builder()
                    .cart(cart)
                    .produit(produit)
                    .libelle(produit.getLibelle())
                    .prix((float) produit.getPrix())
                    .quantite(requestedQty)
                    .build();
        } else {
            int newQty = item.getQuantite() + requestedQty;
            if (newQty > produit.getStock()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity exceeds stock");
            }
            item.setQuantite(newQty);
        }

        cartItemRepository.save(item);
        recalcTotal(cart);
        return toCartResponse(cart);
    }

    @Override
    @Transactional
    public CartResponse updateItem(Integer itemId, UpdateCartItemRequest req) {
        if (req == null || req.quantite() == null || req.quantite() < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be >= 1");
        }
        User user = storeSecurityService.currentUser();
        Cart cart = getOrCreateActiveCart(user);

        CartItem item = cartItemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cart item not found"));

        if (!item.getCart().getId().equals(cart.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cart item not in your cart");
        }

        Produit produit = produitRepository.findById(item.getProduit().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));

        if (req.quantite() > produit.getStock()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity exceeds stock");
        }

        item.setQuantite(req.quantite());
        cartItemRepository.save(item);
        recalcTotal(cart);
        return toCartResponse(cart);
    }

    @Override
    @Transactional
    public void deleteItem(Integer itemId) {
        User user = storeSecurityService.currentUser();
        Cart cart = getOrCreateActiveCart(user);

        CartItem item = cartItemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cart item not found"));

        if (!item.getCart().getId().equals(cart.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cart item not in your cart");
        }
        cartItemRepository.deleteById(itemId);
        recalcTotal(cart);
    }

    @Override
    @Transactional
    public void clear() {
        User user = storeSecurityService.currentUser();
        Cart cart = getOrCreateActiveCart(user);
        cartItemRepository.deleteByCartId(cart.getId());
        cart.setTotal(0f);
        cartRepository.save(cart);
    }

    @Override
    @Transactional
    public OrderResponse checkout(CheckoutRequest req) {
        validateCheckoutRequest(req);
        User user = storeSecurityService.currentUser();
        Cart cart = getOrCreateActiveCart(user);

        List<CartItem> items = cartItemRepository.findByCartId(cart.getId());
        if (items.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cart is empty");
        }

        float total = 0f;
        for (CartItem it : items) {
            Produit p = produitRepository.findById(it.getProduit().getId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
            if (p.getStock() <= 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product out of stock: " + p.getLibelle());
            }
            if (it.getQuantite() > p.getStock()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity exceeds stock for: " + p.getLibelle());
            }
            it.setLibelle(p.getLibelle());
            it.setPrix((float) p.getPrix());
            total += it.getPrix() * it.getQuantite();
        }
        cart.setTotal(total);

        Commande commande = Commande.builder()
                .firstname(user.getPrenom() == null ? "" : user.getPrenom())
                .lastname(user.getNom() == null ? "" : user.getNom())
                .email(user.getEmail())
                .tel(req.tel().trim())
                .city(req.city().trim())
                .adresse(req.adresse().trim())
                .countryCode(req.countryCode() == null ? null : req.countryCode().trim().toUpperCase())
                .user(user)
                .cart(cart)
                .total(total)
                .status(OrderStatus.PENDING)
                .paymentMethod(req.paymentMethod())
                .build();
        commande = commandeRepository.save(commande);

        for (CartItem it : items) {
            Produit p = produitRepository.findById(it.getProduit().getId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));

            OrderItem oi = OrderItem.builder()
                    .commande(commande)
                    .produit(p)
                    .libelle(it.getLibelle())
                    .prix(it.getPrix())
                    .quantite(it.getQuantite())
                    .build();
            orderItemRepository.save(oi);

            int oldStock = p.getStock();
            p.setStock(p.getStock() - it.getQuantite());
            Produit saved = produitRepository.save(p);
            notifyAdminsLowStockTransition(saved, oldStock);
        }

        cart.setStatus(CartStatus.CHECKED_OUT);
        cartRepository.save(cart);

        return toOrderResponse(commande, orderItemRepository.findByCommandeId(commande.getId()));
    }

    private Cart getOrCreateActiveCart(User user) {
        return cartRepository.findByUserIdAndStatus(user.getId(), CartStatus.ACTIVE)
                .orElseGet(() -> cartRepository.save(Cart.builder().user(user).status(CartStatus.ACTIVE).total(0f).build()));
    }

    private void recalcTotal(Cart cart) {
        List<CartItem> items = cartItemRepository.findByCartId(cart.getId());
        float total = 0f;
        for (CartItem it : items) {
            total += it.getPrix() * it.getQuantite();
        }
        cart.setTotal(total);
        cartRepository.save(cart);
    }

    private CartResponse toCartResponse(Cart cart) {
        List<CartItem> items = cartItemRepository.findByCartId(cart.getId());
        List<CartItemResponse> itemResponses = items.stream()
                .map(it -> new CartItemResponse(
                        it.getId(),
                        it.getProduit().getId(),
                        it.getLibelle(),
                        it.getPrix(),
                        it.getQuantite(),
                        it.getProduit().getStock()
                ))
                .toList();
        return new CartResponse(cart.getId(), cart.getStatus(), cart.getTotal(), itemResponses);
    }

    private OrderResponse toOrderResponse(Commande c, List<OrderItem> items) {
        List<OrderItemResponse> lineItems = items.stream()
                .map(i -> new OrderItemResponse(
                        i.getId(),
                        i.getProduit().getId(),
                        i.getLibelle(),
                        i.getPrix(),
                        i.getQuantite()
                ))
                .toList();

        return new OrderResponse(
                c.getId(),
                c.getTotal(),
                c.getStatus(),
                c.getCreatedAt(),
                c.getFirstname(),
                c.getLastname(),
                c.getEmail(),
                c.getTel(),
                c.getCity(),
                c.getAdresse(),
                c.getPaymentMethod(),
                lineItems,
                c.getInvoiceFileName()
        );
    }

    private void validateAddRequest(AddToCartRequest req) {
        if (req == null || req.produitId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product is required");
        }
        if (req.quantite() == null || req.quantite() < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be >= 1");
        }
    }

    private void validateCheckoutRequest(CheckoutRequest req) {
        if (req == null
                || req.tel() == null || req.tel().isBlank()
                || req.city() == null || req.city().isBlank()
                || req.adresse() == null || req.adresse().isBlank()
                || req.paymentMethod() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Checkout fields are required");
        }
    }

    private ProductStockStatus computeStockStatus(int stock) {
        if (stock <= 0) {
            return ProductStockStatus.OUT_OF_STOCK;
        }
        if (stock < 5) {
            return ProductStockStatus.LOW_STOCK;
        }
        return ProductStockStatus.IN_STOCK;
    }

    private void notifyAdminsLowStockTransition(Produit product, int previousStock) {
        ProductStockStatus oldStatus = computeStockStatus(previousStock);
        ProductStockStatus newStatus = computeStockStatus(product.getStock());
        boolean enteredLowStock = oldStatus != ProductStockStatus.LOW_STOCK && newStatus == ProductStockStatus.LOW_STOCK;
        boolean enteredOutOfStock = oldStatus != ProductStockStatus.OUT_OF_STOCK && newStatus == ProductStockStatus.OUT_OF_STOCK;
        if (!enteredLowStock && !enteredOutOfStock) {
            return;
        }
        String title = enteredOutOfStock ? "Product out of stock" : "Low stock alert";
        String message = enteredOutOfStock
                ? "Product \"" + product.getLibelle() + "\" is out of stock."
                : "Product \"" + product.getLibelle() + "\" is low on stock (" + product.getStock() + " left).";
        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            storeNotificationService.notifyUser(admin, title, message, "PRODUCT_STOCK_ALERT", null, null);
        }
    }
}
