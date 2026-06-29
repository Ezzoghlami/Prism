package tn.esprit.projet_pi.DTO.StoreDto.payment;

import jakarta.validation.constraints.NotNull;

public record SimulatePaymentRequest(
        @NotNull Integer orderId,
        boolean success
) {
}
