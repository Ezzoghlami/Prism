package tn.esprit.projet_pi.DTO.StoreDto.order;

import jakarta.validation.constraints.NotNull;
import tn.esprit.projet_pi.Enums.StoreEnums.PaymentMethod;

public record CheckoutRequest(
        String tel,
        String city,
        String adresse,
        String countryCode,
        @NotNull PaymentMethod paymentMethod
) {
}
