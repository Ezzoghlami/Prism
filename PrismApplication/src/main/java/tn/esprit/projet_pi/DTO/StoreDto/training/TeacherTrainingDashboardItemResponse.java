package tn.esprit.projet_pi.DTO.StoreDto.training;

import tn.esprit.projet_pi.Enums.StoreEnums.TrainingProposalStatus;

import java.util.List;

public record TeacherTrainingDashboardItemResponse(
        Integer proposalId,
        Integer productId,
        String title,
        double price,
        TrainingProposalStatus status,
        String rejectionReason,
        int salesCount,
        double revenue,
        List<TrainingBuyerResponse> buyers
) {
}
