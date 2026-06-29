package tn.esprit.projet_pi.DTO.StoreDto.analytics;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StoreActivityHeartbeatRequest(
        @NotBlank @Size(max = 120) String sessionId,
        @NotBlank @Size(max = 500) String path
) {
}
