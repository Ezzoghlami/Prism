package tn.esprit.projet_pi.DTO.StoreDto.analytics;

import java.util.List;

public record AdminStoreAnalyticsResponse(
        double totalRevenue,
        double revenueThisMonth,
        long totalOrders,
        long paidOrders,
        long pendingOrders,
        long cancelledOrRefundedOrders,
        double averageOrderValue,
        long totalProducts,
        long featuredProducts,
        long lowStockProducts,
        long outOfStockProducts,
        long totalCategories,
        long externalPendingApproval,
        long activeCarts,
        long customersOnlineNow,
        long activeMarketplaceVisitors,
        long onlineClientsNow,
        long ordersToday,
        long newCustomersThisWeek,
        List<AnalyticsOnlineClientResponse> onlineClientsList,
        List<AnalyticsLabelValueResponse> dailyVisitorsTrend,
        List<AnalyticsLabelValueResponse> ordersByStatus,
        List<AnalyticsLabelValueResponse> revenueTrend,
        List<AnalyticsTopItemResponse> topSellingProducts,
        List<AnalyticsTopItemResponse> topCategoriesBySales,
        List<AnalyticsRecentOrderResponse> recentOrders,
        List<AnalyticsRecentOrderResponse> recentPayments,
        List<AnalyticsLabelValueResponse> activePaths,
        long onlineVisitors,
        long totalSessionsToday,
        long pageViewsToday,
        long productViewsToday,
        double revenueToday,
        double conversionRate,
        List<AnalyticsLabelValueResponse> liveVisitorsTimeline,
        List<AnalyticsLabelValueResponse> salesTimeline,
        List<StoreTopViewedProductResponse> topViewedProducts
) {
}
