package tn.esprit.projet_pi.DTO.StoreDto.payment;

import jakarta.validation.constraints.NotBlank;

public record StripeConfirmRequest(
        @NotBlank String sessionId
) {
}
