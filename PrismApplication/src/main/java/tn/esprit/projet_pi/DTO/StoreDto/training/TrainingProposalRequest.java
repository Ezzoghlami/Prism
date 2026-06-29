package tn.esprit.projet_pi.DTO.StoreDto.training;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record TrainingProposalRequest(
        @NotBlank String title,
        @NotBlank String description,
        String imageName,
        @NotNull @PositiveOrZero Double price,
        String formatLabel,
        String packLabel
) {
}
