package tn.esprit.projet_pi.DTO.StoreDto.invoice;

public record InvoiceLineSnapshot(
        String libelle,
        int quantite,
        double unitPriceHt,
        double unitTva,
        double unitPriceTtc,
        double lineTotalTtc,
        double vatRatePercent
) {
}
