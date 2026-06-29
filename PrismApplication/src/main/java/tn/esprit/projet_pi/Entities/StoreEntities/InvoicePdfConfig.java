package tn.esprit.projet_pi.Entities.StoreEntities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "invoice_pdf_config")
public class InvoicePdfConfig {

    public static final int SINGLETON_ID = 1;

    @Id
    private Integer id = SINGLETON_ID;

    @Column(nullable = false, precision = 10, scale = 4)
    private BigDecimal vatRatePercent;

    @Column(nullable = false, length = 20)
    private String mode = "MANUAL";

    @Column(nullable = false, length = 255)
    private String companyName;

    @Column(length = 500)
    private String companyLine1;

    @Column(length = 500)
    private String companyLine2;

    @Column(length = 500)
    private String companyWebsite;

    @Column(length = 120)
    private String matriculeFiscal;

    @Column(length = 255)
    private String companyEmail;

    @Column(length = 80)
    private String companyPhone;

    @Column(length = 255)
    private String logoClasspath;

    @Column(length = 255)
    private String signatureImageClasspath;

    @Column(length = 255)
    private String stampImageClasspath;

    @Column(length = 255)
    private String invoicePrefix;

    @Column(length = 255)
    private String signatureText;

    @Column(columnDefinition = "LONGTEXT")
    private String signatureDataUrl;

    @Column(length = 255)
    private String signatureSignedBy;

    @Column
    private LocalDateTime signatureSignedAt;

    @Column(length = 255)
    private String defaultPaymentLabel;

    @Column(nullable = false)
    private Boolean showVatBreakdown = true;

    @Column(nullable = false)
    private Boolean showCompanyLogo = true;

    @Column(nullable = false)
    private Boolean showSignature = false;

    @Column(nullable = false)
    private Boolean showLegalNote = true;

    @Column(nullable = false)
    private Boolean showPaymentDetails = true;

    @Column(columnDefinition = "TEXT")
    private String footerNotes;

    @Column(columnDefinition = "TEXT")
    private String customLegalText;

    @Column(columnDefinition = "TEXT")
    private String paymentMethodVatRulesJson;

    @Column(columnDefinition = "TEXT")
    private String countryVatRulesJson;

    @Column(nullable = false, length = 32)
    private String currencyLabel = "TND";

    @Column(nullable = false, length = 500)
    private String thankYouMessage = "Merci pour votre confiance.";
}
