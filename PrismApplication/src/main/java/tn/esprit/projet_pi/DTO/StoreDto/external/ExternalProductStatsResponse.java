package tn.esprit.projet_pi.DTO.StoreDto.external;

import java.util.List;

public record ExternalProductStatsResponse(
        long total,
        long pending,
        long approved,
        long rejected,
        long published,
        double averageScore,
        List<ExternalProductSourceCountResponse> sources
) {
}
