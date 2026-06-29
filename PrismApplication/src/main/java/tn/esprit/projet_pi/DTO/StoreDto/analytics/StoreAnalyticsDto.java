package tn.esprit.projet_pi.DTO.StoreDto.analytics;

import java.util.List;

public record StoreAnalyticsDto(
        long onlineVisitors,
        long totalSessionsToday,
        long pageViewsToday,
        long productViewsToday,
        long ordersToday,
        double revenueToday,
        double conversionRate,
        List<AnalyticsLabelValueResponse> liveVisitorsTimeline,
        List<AnalyticsLabelValueResponse> salesTimeline,
        List<StoreTopViewedProductResponse> topViewedProducts
) {
}
