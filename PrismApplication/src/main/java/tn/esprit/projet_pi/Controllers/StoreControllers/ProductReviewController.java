package tn.esprit.projet_pi.Controllers.StoreControllers;

import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.StoreDto.review.ProductReviewRequest;
import tn.esprit.projet_pi.DTO.StoreDto.review.ProductReviewSummaryResponse;
import tn.esprit.projet_pi.Services.StoreServices.ProductReviewService;

@RestController
@CrossOrigin("*")
public class ProductReviewController {

    private final ProductReviewService productReviewService;

    public ProductReviewController(ProductReviewService productReviewService) {
        this.productReviewService = productReviewService;
    }

    @GetMapping("/api/products/{productId}/reviews")
    public ProductReviewSummaryResponse listByProduct(@PathVariable Integer productId) {
        return productReviewService.listByProduct(productId);
    }

    @PutMapping("/api/products/{productId}/reviews/me")
    public ProductReviewSummaryResponse upsertMine(@PathVariable Integer productId, @RequestBody ProductReviewRequest request) {
        return productReviewService.upsertMine(productId, request);
    }

    @DeleteMapping("/api/products/{productId}/reviews/me")
    public ProductReviewSummaryResponse deleteMine(@PathVariable Integer productId) {
        return productReviewService.deleteMine(productId);
    }

    @DeleteMapping("/api/admin/products/reviews/{reviewId}")
    public void deleteAsAdmin(@PathVariable Integer reviewId) {
        productReviewService.deleteAsAdmin(reviewId);
    }
}
