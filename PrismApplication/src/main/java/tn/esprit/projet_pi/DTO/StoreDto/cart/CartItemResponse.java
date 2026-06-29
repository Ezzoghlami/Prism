package tn.esprit.projet_pi.DTO.StoreDto.cart;

public record CartItemResponse(
        Integer id,
        Integer produitId,
        String libelle,
        float prix,
        int quantite,
        int stockDisponible
) {
}
