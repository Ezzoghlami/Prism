package tn.esprit.projet_pi.DTO.StoreDto.invoice;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record InvoicePdfSettingsRequest(
        @NotNull @DecimalMin("0.0") @DecimalMax("100.0") BigDecimal vatRatePercent,
        @NotBlank @Size(max = 20) String mode,
        @NotBlank @Size(max = 255) String companyName,
        @Size(max = 500) String companyLine1,
        @Size(max = 500) String companyLine2,
        @Size(max = 500) String companyWebsite,
        @Size(max = 120) String matriculeFiscal,
        @Size(max = 255) String companyEmail,
        @Size(max = 80) String companyPhone,
        @Size(max = 255) String logoClasspath,
        @Size(max = 255) String signatureImageClasspath,
        @Size(max = 255) String stampImageClasspath,
        @Size(max = 255) String invoicePrefix,
        @Size(max = 255) String signatureText,
        String signatureDataUrl,
        @Size(max = 255) String defaultPaymentLabel,
        @NotNull Boolean showVatBreakdown,
        @NotNull Boolean showCompanyLogo,
        @NotNull Boolean showSignature,
        @NotNull Boolean showLegalNote,
        @NotNull Boolean showPaymentDetails,
        String footerNotes,
        String customLegalText,
        @Valid List<InvoicePaymentVatRuleDto> paymentVatRules,
        @Valid List<InvoiceCountryVatRuleDto> countryVatRules,
        String paymentMethodVatRulesJson,
        String countryVatRulesJson,
        @NotBlank @Size(max = 32) String currencyLabel,
        @NotBlank @Size(max = 500) String thankYouMessage
) {
}
