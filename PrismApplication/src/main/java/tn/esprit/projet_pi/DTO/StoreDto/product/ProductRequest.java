package tn.esprit.projet_pi.DTO.StoreDto.product;

public record ProductRequest(
        String libelle,
        Double prix,
        Integer stock,
        Boolean featured,
        String ref,
        String imageName,
        Integer categorieId
) {
}
