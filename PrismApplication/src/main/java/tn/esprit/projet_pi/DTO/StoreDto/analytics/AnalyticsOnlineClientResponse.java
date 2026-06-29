package tn.esprit.projet_pi.DTO.StoreDto.analytics;

import java.time.LocalDateTime;

public record AnalyticsOnlineClientResponse(
        Long userId,
        String userName,
        String userEmail,
        String userRole,
        String currentPath,
        LocalDateTime lastSeenAt
) {
}
