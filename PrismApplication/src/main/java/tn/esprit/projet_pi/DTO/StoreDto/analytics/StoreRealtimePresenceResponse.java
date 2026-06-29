package tn.esprit.projet_pi.DTO.StoreDto.analytics;

import java.time.LocalDateTime;
import java.util.List;

public record StoreRealtimePresenceResponse(
        long onlineClientsNow,
        List<AnalyticsOnlineClientResponse> onlineClientsList,
        LocalDateTime generatedAt
) {
}
