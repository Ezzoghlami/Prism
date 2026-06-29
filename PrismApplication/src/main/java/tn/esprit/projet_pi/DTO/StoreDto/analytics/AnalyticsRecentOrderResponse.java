package tn.esprit.projet_pi.DTO.StoreDto.analytics;

import java.time.LocalDateTime;

public record AnalyticsRecentOrderResponse(
        Integer id,
        String customerName,
        String status,
        double total,
        LocalDateTime createdAt
) {
}
