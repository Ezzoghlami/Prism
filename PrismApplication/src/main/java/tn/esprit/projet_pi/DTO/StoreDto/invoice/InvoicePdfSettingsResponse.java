package tn.esprit.projet_pi.DTO.StoreDto.invoice;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record InvoicePdfSettingsResponse(
        BigDecimal vatRatePercent,
        String mode,
        String companyName,
        String companyLine1,
        String companyLine2,
        String companyWebsite,
        String matriculeFiscal,
        String companyEmail,
        String companyPhone,
        String logoClasspath,
        String signatureImageClasspath,
        String stampImageClasspath,
        String invoicePrefix,
        String signatureText,
        String signatureDataUrl,
        String signatureSignedBy,
        LocalDateTime signatureSignedAt,
        String defaultPaymentLabel,
        Boolean showVatBreakdown,
        Boolean showCompanyLogo,
        Boolean showSignature,
        Boolean showLegalNote,
        Boolean showPaymentDetails,
        String footerNotes,
        String customLegalText,
        List<InvoicePaymentVatRuleDto> paymentVatRules,
        List<InvoiceCountryVatRuleDto> countryVatRules,
        String paymentMethodVatRulesJson,
        String countryVatRulesJson,
        String currencyLabel,
        String thankYouMessage
) {
}
