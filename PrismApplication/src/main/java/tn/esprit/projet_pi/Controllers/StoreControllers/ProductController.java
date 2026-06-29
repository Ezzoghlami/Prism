package tn.esprit.projet_pi.Controllers.StoreControllers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.StoreDto.product.ProductRequest;
import tn.esprit.projet_pi.DTO.StoreDto.product.ProductRecommendationResponse;
import tn.esprit.projet_pi.DTO.StoreDto.product.ProductResponse;
import tn.esprit.projet_pi.DTO.StoreDto.product.UpdateStockRequest;
import tn.esprit.projet_pi.Services.StoreServices.ProductImageStorageService;
import tn.esprit.projet_pi.Services.StoreServices.ProductRecommendationService;
import tn.esprit.projet_pi.Services.StoreServices.ProductService;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@CrossOrigin("*")
public class ProductController {

    private final ProductService productService;
    private final ProductImageStorageService productImageStorageService;
    private final ProductRecommendationService productRecommendationService;

    public ProductController(ProductService productService,
                             ProductImageStorageService productImageStorageService,
                             ProductRecommendationService productRecommendationService) {
        this.productService = productService;
        this.productImageStorageService = productImageStorageService;
        this.productRecommendationService = productRecommendationService;
    }

    @GetMapping
    public Page<ProductResponse> list(@PageableDefault(size = 12) Pageable pageable) {
        return productService.list(pageable);
    }

    @GetMapping("/{id}")
    public ProductResponse get(@PathVariable Integer id) {
        return productService.getById(id);
    }

    @GetMapping("/search")
    public Page<ProductResponse> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Integer categorieId,
            @RequestParam(required = false, defaultValue = "true") Boolean onlyActiveCategory,
            @RequestParam(required = false) Boolean onlyAvailable,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @PageableDefault(size = 12) Pageable pageable
    ) {
        return productService.search(q, categorieId, onlyActiveCategory, onlyAvailable, minPrice, maxPrice, pageable);
    }

    @GetMapping("/recommendations/me")
    public List<ProductRecommendationResponse> recommendForMe(
            @RequestParam(defaultValue = "6") Integer limit
    ) {
        int safeLimit = limit == null ? 6 : limit;
        return productRecommendationService.recommendForCurrentUser(safeLimit);
    }

    @PostMapping
    public ProductResponse create(@RequestBody ProductRequest req) {
        return productService.create(req);
    }

    @PutMapping("/{id}")
    public ProductResponse update(@PathVariable Integer id, @RequestBody ProductRequest req) {
        return productService.update(id, req);
    }

    @PatchMapping("/{id}/stock")
    public ProductResponse updateStock(@PathVariable Integer id, @RequestBody UpdateStockRequest req) {
        return productService.updateStock(id, req.stock() == null ? -1 : req.stock());
    }

    @PatchMapping("/{id}/toggle-featured")
    public ProductResponse toggleFeatured(@PathVariable Integer id) {
        return productService.toggleFeatured(id);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Integer id) {
        productService.delete(id);
    }

    @PostMapping(value = "/upload-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public String uploadImage(@RequestPart("file") MultipartFile file) {
        return productImageStorageService.storeProductImage(file);
    }
}
