package tn.esprit.projet_pi.DTO.StoreDto.product;

import java.time.LocalDateTime;
import tn.esprit.projet_pi.Enums.StoreEnums.ProductStockStatus;

public record ProductResponse(
        Integer id,
        String libelle,
        double prix,
        int stock,
        boolean featured,
        String ref,
        String imageName,
        LocalDateTime updatedAt,
        Integer categorieId,
        String categorieNom,
        boolean categorieActive,
        Long sellerId,
        String sourceType,
        Integer sourceProposalId,
        ProductStockStatus stockStatus,
        double averageRating,
        long reviewCount
) {
}
