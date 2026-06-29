package tn.esprit.projet_pi.DTO.StoreDto.analytics;

public record AnalyticsTopItemResponse(
        String label,
        double amount,
        long quantity
) {
}
