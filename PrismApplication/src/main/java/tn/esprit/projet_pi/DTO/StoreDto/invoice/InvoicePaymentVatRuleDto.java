package tn.esprit.projet_pi.DTO.StoreDto.invoice;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.esprit.projet_pi.Enums.StoreEnums.PaymentMethod;

import java.math.BigDecimal;

public record InvoicePaymentVatRuleDto(
        @NotNull PaymentMethod paymentMethod,
        @NotNull @DecimalMin("0.0") @DecimalMax("100.0") BigDecimal vatRatePercent,
        @Size(max = 255) String label,
        @NotNull Boolean active
) {
}
