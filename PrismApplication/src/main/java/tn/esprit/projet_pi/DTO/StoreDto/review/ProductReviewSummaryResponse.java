package tn.esprit.projet_pi.DTO.StoreDto.review;

import java.util.List;

public record ProductReviewSummaryResponse(
        Integer productId,
        double averageRating,
        long totalReviews,
        List<ProductReviewResponse> reviews
) {
}
