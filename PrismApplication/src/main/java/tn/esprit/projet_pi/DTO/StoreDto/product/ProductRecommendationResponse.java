package tn.esprit.projet_pi.DTO.StoreDto.product;

public record ProductRecommendationResponse(
        Integer productId,
        String libelle,
        double prix,
        int stock,
        String imageName,
        Integer categorieId,
        String categorieNom,
        double score,
        String reason
) {
}
