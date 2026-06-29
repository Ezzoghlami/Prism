package tn.esprit.projet_pi.DTO.StoreDto.order;

public record AdminOrderLineResponse(
        Integer id,
        Integer produitId,
        String libelle,
        double unitPriceHt,
        double unitPriceTva,
        double unitPriceTtc,
        int quantite,
        double lineTotalTtc,
        double vatRatePercent
) {
}
