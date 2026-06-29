package tn.esprit.projet_pi.DTO.StoreDto.training;

import jakarta.validation.constraints.NotBlank;

public record TrainingRejectRequest(
        @NotBlank String reason
) {
}
