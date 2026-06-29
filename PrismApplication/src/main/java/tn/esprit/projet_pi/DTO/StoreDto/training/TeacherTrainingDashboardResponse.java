package tn.esprit.projet_pi.DTO.StoreDto.training;

import java.util.List;

public record TeacherTrainingDashboardResponse(
        int totalProposals,
        int approvedCount,
        int pendingCount,
        int rejectedCount,
        int onSaleCount,
        int totalSales,
        double totalRevenue,
        List<TeacherTrainingDashboardItemResponse> items
) {
}
