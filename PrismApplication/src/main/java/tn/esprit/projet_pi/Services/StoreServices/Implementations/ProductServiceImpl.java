package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import jakarta.transaction.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.StoreDto.product.ProductRequest;
import tn.esprit.projet_pi.DTO.StoreDto.product.ProductResponse;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.Categorie;
import tn.esprit.projet_pi.Entities.StoreEntities.Produit;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.StoreEnums.ProductStockStatus;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.CategorieRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.ProductReviewRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.ProduitRepository;
import tn.esprit.projet_pi.Services.StoreServices.ProductService;
import tn.esprit.projet_pi.Services.StoreServices.StoreNotificationService;

@Service
public class ProductServiceImpl implements ProductService {

    private final ProduitRepository produitRepository;
    private final CategorieRepository categorieRepository;
    private final StoreSecurityService storeSecurityService;
    private final UserRepository userRepository;
    private final StoreNotificationService storeNotificationService;
    private final ProductReviewRepository productReviewRepository;

    public ProductServiceImpl(ProduitRepository produitRepository,
                              CategorieRepository categorieRepository,
                              StoreSecurityService storeSecurityService,
                              UserRepository userRepository,
                              StoreNotificationService storeNotificationService,
                              ProductReviewRepository productReviewRepository) {
        this.produitRepository = produitRepository;
        this.categorieRepository = categorieRepository;
        this.storeSecurityService = storeSecurityService;
        this.userRepository = userRepository;
        this.storeNotificationService = storeNotificationService;
        this.productReviewRepository = productReviewRepository;
    }

    @Override
    @Transactional
    public Page<ProductResponse> list(Pageable pageable) {
        return produitRepository.findAll(pageable).map(this::toResponse);
    }

    @Override
    @Transactional
    public ProductResponse getById(Integer id) {
        return toResponse(findEntity(id));
    }

    @Override
    public ProductResponse create(ProductRequest req) {
        storeSecurityService.requireAdmin();
        validateRequest(req);
        String ref = req.ref().trim();
        if (produitRepository.existsByRef(ref)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product ref already exists");
        }

        Categorie categorie = categorieRepository.findById(req.categorieId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));

        Produit p = Produit.builder()
                .libelle(req.libelle().trim())
                .prix(req.prix())
                .stock(req.stock())
                .featured(Boolean.TRUE.equals(req.featured()))
                .ref(ref)
                .imageName(req.imageName())
                .categorie(categorie)
                .build();

        return toResponse(produitRepository.save(p));
    }

    @Override
    public ProductResponse update(Integer id, ProductRequest req) {
        storeSecurityService.requireAdmin();
        validateRequest(req);
        Produit p = findEntity(id);

        String newRef = req.ref().trim();
        if (!p.getRef().equalsIgnoreCase(newRef) && produitRepository.existsByRef(newRef)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product ref already exists");
        }

        Categorie categorie = categorieRepository.findById(req.categorieId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));

        p.setLibelle(req.libelle().trim());
        p.setPrix(req.prix());
        p.setStock(req.stock());
        p.setFeatured(Boolean.TRUE.equals(req.featured()));
        p.setRef(newRef);
        p.setImageName(req.imageName());
        p.setCategorie(categorie);

        return toResponse(produitRepository.save(p));
    }

    @Override
    public void delete(Integer id) {
        storeSecurityService.requireAdmin();
        if (!produitRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found");
        }
        produitRepository.deleteById(id);
    }

    @Override
    @Transactional
    public Page<ProductResponse> search(String q, Integer categorieId, Boolean onlyActiveCategory, Boolean onlyAvailable, Double minPrice, Double maxPrice, Pageable pageable) {
        return produitRepository.search(q, categorieId, onlyActiveCategory, onlyAvailable, minPrice, maxPrice, pageable)
                .map(this::toResponse);
    }

    @Override
    public ProductResponse updateStock(Integer id, int stock) {
        storeSecurityService.requireAdmin();
        if (stock < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock must be >= 0");
        }
        Produit p = findEntity(id);
        int oldStock = p.getStock();
        p.setStock(stock);
        Produit saved = produitRepository.save(p);
        notifyAdminsLowStockTransition(saved, oldStock);
        return toResponse(saved);
    }

    @Override
    public ProductResponse toggleFeatured(Integer id) {
        storeSecurityService.requireAdmin();
        Produit p = findEntity(id);
        p.setFeatured(!p.isFeatured());
        return toResponse(produitRepository.save(p));
    }

    private Produit findEntity(Integer id) {
        return produitRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
    }

    private void validateRequest(ProductRequest req) {
        if (req == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request body is required");
        }
        if (req.libelle() == null || req.libelle().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product name is required");
        }
        if (req.prix() == null || req.prix() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Price must be >= 0");
        }
        if (req.stock() == null || req.stock() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock must be >= 0");
        }
        if (req.ref() == null || req.ref().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ref is required");
        }
        if (req.categorieId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category is required");
        }
    }

    private ProductResponse toResponse(Produit p) {
        Double averageRating = productReviewRepository.averageRatingByProductId(p.getId());
        long reviewCount = productReviewRepository.countByProduitId(p.getId());
        return new ProductResponse(
                p.getId(),
                p.getLibelle(),
                p.getPrix(),
                p.getStock(),
                p.isFeatured(),
                p.getRef(),
                p.getImageName(),
                p.getUpdatedAt(),
                p.getCategorie().getId(),
                p.getCategorie().getNom(),
                p.getCategorie().isActive(),
                p.getSeller() == null ? null : p.getSeller().getId(),
                p.getSourceType(),
                p.getSourceProposalId(),
                computeStockStatus(p.getStock()),
                averageRating == null ? 0d : averageRating,
                reviewCount
        );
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
