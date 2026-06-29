package tn.esprit.projet_pi.DTO.StoreDto.analytics;

public record StoreTopViewedProductResponse(
        Integer productId,
        String productName,
        long views
) {
}
