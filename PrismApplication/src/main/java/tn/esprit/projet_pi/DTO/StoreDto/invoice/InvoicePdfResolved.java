package tn.esprit.projet_pi.DTO.StoreDto.invoice;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record InvoicePdfResolved(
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
        String paymentMethodVatRulesJson,
        String countryVatRulesJson,
        List<InvoicePaymentVatRuleDto> paymentVatRules,
        List<InvoiceCountryVatRuleDto> countryVatRules,
        boolean showVatBreakdown,
        boolean showCompanyLogo,
        boolean showSignature,
        boolean showLegalNote,
        boolean showPaymentDetails,
        String footerNotes,
        String customLegalText,
        String currencyLabel,
        String thankYouMessage
) {
}
