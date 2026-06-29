package tn.esprit.projet_pi.DTO.StoreDto.external;

public record ExternalProductImportResponse(
        int importedCount,
        String source,
        String message
) {
}
