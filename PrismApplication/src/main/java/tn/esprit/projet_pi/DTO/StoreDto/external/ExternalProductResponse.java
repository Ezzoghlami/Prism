package tn.esprit.projet_pi.DTO.StoreDto.external;

import tn.esprit.projet_pi.Enums.StoreEnums.ImportStatus;

import java.time.LocalDateTime;

public record ExternalProductResponse(
        Integer id,
        String externalName,
        String externalCategory,
        double externalPrice,
        String externalImageUrl,
        String source,
        Double externalRating,
        Integer externalSalesCount,
        Double aiScore,
        String reason,
        ImportStatus status,
        LocalDateTime createdAt,
        LocalDateTime approvedAt,
        LocalDateTime publishedAt,
        Integer publishedProductId
) {
}
