package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.DTO.StoreDto.product.ProductRecommendationResponse;

import java.util.List;

public interface ProductRecommendationService {
    List<ProductRecommendationResponse> recommendForCurrentUser(int limit);
}
