package tn.esprit.projet_pi.DTO.StoreDto.cart;

public record AddToCartRequest(
        Integer produitId,
        Integer quantite
) {
}
