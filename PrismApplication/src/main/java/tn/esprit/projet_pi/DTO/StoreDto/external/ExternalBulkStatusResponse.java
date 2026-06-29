package tn.esprit.projet_pi.DTO.StoreDto.external;

public record ExternalBulkStatusResponse(
        int requested,
        int processed,
        int skipped
) {
}
