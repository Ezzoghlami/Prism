package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.DTO.StoreDto.review.ProductReviewRequest;
import tn.esprit.projet_pi.DTO.StoreDto.review.ProductReviewSummaryResponse;

public interface ProductReviewService {
    ProductReviewSummaryResponse listByProduct(Integer productId);

    ProductReviewSummaryResponse upsertMine(Integer productId, ProductReviewRequest request);

    ProductReviewSummaryResponse deleteMine(Integer productId);

    void deleteAsAdmin(Integer reviewId);
}
