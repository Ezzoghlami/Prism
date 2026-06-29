package tn.esprit.projet_pi.DTO.StoreDto.order;

public record OrderItemResponse(
        Integer id,
        Integer produitId,
        String libelle,
        float prix,
        int quantite
) {
}
