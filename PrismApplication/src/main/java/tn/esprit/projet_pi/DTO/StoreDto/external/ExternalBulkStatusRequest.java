package tn.esprit.projet_pi.DTO.StoreDto.external;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record ExternalBulkStatusRequest(
        @NotEmpty List<Integer> ids,
        @NotNull String action
) {
}
