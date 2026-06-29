package tn.esprit.projet_pi.DTO.StoreDto.training;

import tn.esprit.projet_pi.Enums.StoreEnums.TrainingProposalStatus;

import java.time.LocalDateTime;

public record TrainingProposalResponse(
        Integer id,
        Long teacherId,
        String teacherName,
        String teacherEmail,
        String title,
        String description,
        String imageName,
        double price,
        String formatLabel,
        String packLabel,
        TrainingProposalStatus status,
        String rejectionReason,
        Integer publishedProductId,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime reviewedAt
) {
}
