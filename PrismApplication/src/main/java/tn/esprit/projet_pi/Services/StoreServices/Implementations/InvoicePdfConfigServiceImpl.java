package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import jakarta.annotation.PostConstruct;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.Config.MaraneConfig.ApplicationUploadPaths;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoiceCountryVatRuleDto;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePaymentVatRuleDto;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfResolved;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfSettingsRequest;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfSettingsResponse;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.InvoicePdfConfig;
import tn.esprit.projet_pi.Enums.StoreEnums.PaymentMethod;
import tn.esprit.projet_pi.Repositories.StoreRepositories.InvoicePdfConfigRepository;
import tn.esprit.projet_pi.Services.StoreServices.InvoicePdfConfigService;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class InvoicePdfConfigServiceImpl implements InvoicePdfConfigService {
    private static final int SIGNATURE_DATA_URL_MAX_CHARS = 3_000_000;

    private final InvoicePdfConfigRepository repository;
    private final ObjectMapper objectMapper;
    private final StoreSecurityService storeSecurityService;
    private final ApplicationUploadPaths uploadPaths;

    @Value("${app.invoice.vat-rate-percent:19}")
    private BigDecimal vatRatePercent;
    @Value("${app.invoice.company-name:PRISM}")
    private String companyName;
    @Value("${app.invoice.company-line1:}")
    private String companyLine1;
    @Value("${app.invoice.company-line2:}")
    private String companyLine2;
    @Value("${app.invoice.matricule-fiscal:}")
    private String matriculeFiscal;
    @Value("${app.invoice.company-email:}")
    private String companyEmail;
    @Value("${app.invoice.company-phone:}")
    private String companyPhone;
    @Value("${app.invoice.logo-classpath:}")
    private String logoClasspath;

    public InvoicePdfConfigServiceImpl(
            InvoicePdfConfigRepository repository,
            ObjectMapper objectMapper,
            StoreSecurityService storeSecurityService,
            ApplicationUploadPaths uploadPaths
    ) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.storeSecurityService = storeSecurityService;
        this.uploadPaths = uploadPaths;
    }

    @PostConstruct
    public void seedDefaultsIfEmpty() {
        if (repository.findById(InvoicePdfConfig.SINGLETON_ID).isEmpty()) {
            repository.save(buildEntityFromProperties());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public InvoicePdfSettingsResponse getSettings() {
        return repository.findById(InvoicePdfConfig.SINGLETON_ID)
                .map(this::toResponse)
                .orElseGet(() -> toResponse(buildEntityFromProperties()));
    }

    @Override
    @Transactional
    public InvoicePdfSettingsResponse updateSettings(InvoicePdfSettingsRequest request) {
        InvoicePdfConfig entity = repository.findById(InvoicePdfConfig.SINGLETON_ID).orElse(new InvoicePdfConfig());
        entity.setId(InvoicePdfConfig.SINGLETON_ID);
        applyRequest(entity, request);
        applyDigitalSignatureMetadata(entity);
        return toResponse(repository.save(entity));
    }

    @Override
    @Transactional
    public InvoicePdfSettingsResponse uploadCompanyLogo(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Logo file is required");
        }
        InvoicePdfConfig entity = repository.findById(InvoicePdfConfig.SINGLETON_ID).orElse(buildEntityFromProperties());
        String previous = nullToEmpty(entity.getLogoClasspath());
        String newRelative = storeInvoiceAsset(file, "logo");
        entity.setLogoClasspath(newRelative);
        entity.setShowCompanyLogo(true);
        InvoicePdfConfig saved = repository.save(entity);
        deleteUploadedAssetIfExists(previous);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public InvoicePdfSettingsResponse removeCompanyLogo() {
        InvoicePdfConfig entity = repository.findById(InvoicePdfConfig.SINGLETON_ID).orElse(buildEntityFromProperties());
        String previous = nullToEmpty(entity.getLogoClasspath());
        entity.setLogoClasspath("");
        entity.setShowCompanyLogo(false);
        InvoicePdfConfig saved = repository.save(entity);
        deleteUploadedAssetIfExists(previous);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public InvoicePdfResolved resolveForGeneration() {
        return repository.findById(InvoicePdfConfig.SINGLETON_ID)
                .map(this::toResolved)
                .orElseGet(() -> toResolved(buildEntityFromProperties()));
    }

    @Override
    public InvoicePdfResolved resolveFromDraft(InvoicePdfSettingsRequest request) {
        InvoicePdfConfig temp = new InvoicePdfConfig();
        temp.setId(InvoicePdfConfig.SINGLETON_ID);
        applyRequest(temp, request);
        applyDigitalSignatureMetadata(temp);
        return toResolved(temp);
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal resolveVatRateFor(String paymentMethod, String countryCode) {
        InvoicePdfResolved cfg = resolveForGeneration();
        if ("AUTOMATIC".equalsIgnoreCase(cfg.mode())) {
            if (paymentMethod != null && cfg.paymentVatRules() != null) {
                String methodUpper = paymentMethod.toUpperCase(Locale.ROOT);
                for (InvoicePaymentVatRuleDto rule : cfg.paymentVatRules()) {
                    if (Boolean.TRUE.equals(rule.active()) && rule.paymentMethod().name().equals(methodUpper)) {
                        return rule.vatRatePercent();
                    }
                }
            }
            if (countryCode != null && cfg.countryVatRules() != null) {
                String countryUpper = countryCode.toUpperCase(Locale.ROOT);
                for (InvoiceCountryVatRuleDto rule : cfg.countryVatRules()) {
                    if (Boolean.TRUE.equals(rule.active()) && rule.countryCode().toUpperCase(Locale.ROOT).equals(countryUpper)) {
                        return rule.vatRatePercent();
                    }
                }
            }
        }
        return cfg.vatRatePercent();
    }

    private InvoicePdfConfig buildEntityFromProperties() {
        InvoicePdfConfig c = new InvoicePdfConfig();
        c.setId(InvoicePdfConfig.SINGLETON_ID);
        c.setVatRatePercent(vatRatePercent);
        c.setMode("MANUAL");
        c.setCompanyName(companyName);
        c.setCompanyLine1(nullToEmpty(companyLine1));
        c.setCompanyLine2(nullToEmpty(companyLine2));
        c.setCompanyWebsite("");
        c.setMatriculeFiscal(nullToEmpty(matriculeFiscal));
        c.setCompanyEmail(nullToEmpty(companyEmail));
        c.setCompanyPhone(nullToEmpty(companyPhone));
        c.setLogoClasspath(nullToEmpty(logoClasspath));
        c.setSignatureImageClasspath("");
        c.setStampImageClasspath("");
        c.setInvoicePrefix("INV");
        c.setSignatureText("Store Administration");
        c.setSignatureDataUrl("");
        c.setSignatureSignedBy("");
        c.setSignatureSignedAt(null);
        c.setDefaultPaymentLabel("Card / Stripe");
        c.setShowVatBreakdown(true);
        c.setShowCompanyLogo(true);
        c.setShowSignature(false);
        c.setShowLegalNote(true);
        c.setShowPaymentDetails(true);
        c.setFooterNotes("");
        c.setCustomLegalText("");
        c.setPaymentMethodVatRulesJson(serializePaymentRules(defaultPaymentRules()));
        c.setCountryVatRulesJson(serializeCountryRules(defaultCountryRules()));
        c.setCurrencyLabel("TND");
        c.setThankYouMessage("Thank you for your trust.");
        return c;
    }

    private static String nullToEmpty(String s) {
        return s == null ? "" : s;
    }

    private void applyRequest(InvoicePdfConfig entity, InvoicePdfSettingsRequest r) {
        entity.setVatRatePercent(r.vatRatePercent());
        entity.setMode(r.mode());
        entity.setCompanyName(r.companyName());
        entity.setCompanyLine1(nullToEmpty(r.companyLine1()));
        entity.setCompanyLine2(nullToEmpty(r.companyLine2()));
        entity.setCompanyWebsite(nullToEmpty(r.companyWebsite()));
        entity.setMatriculeFiscal(nullToEmpty(r.matriculeFiscal()));
        entity.setCompanyEmail(nullToEmpty(r.companyEmail()));
        entity.setCompanyPhone(nullToEmpty(r.companyPhone()));
        entity.setLogoClasspath(nullToEmpty(r.logoClasspath()));
        entity.setSignatureImageClasspath(nullToEmpty(r.signatureImageClasspath()));
        entity.setStampImageClasspath(nullToEmpty(r.stampImageClasspath()));
        entity.setInvoicePrefix(nullToEmpty(r.invoicePrefix()));
        entity.setSignatureText(nullToEmpty(r.signatureText()));
        entity.setSignatureDataUrl(normalizeSignatureDataUrl(r.signatureDataUrl()));
        entity.setDefaultPaymentLabel(nullToEmpty(r.defaultPaymentLabel()));
        entity.setShowVatBreakdown(r.showVatBreakdown());
        entity.setShowCompanyLogo(r.showCompanyLogo());
        entity.setShowSignature(r.showSignature());
        entity.setShowLegalNote(r.showLegalNote());
        entity.setShowPaymentDetails(r.showPaymentDetails());
        entity.setFooterNotes(r.footerNotes() == null ? "" : r.footerNotes());
        entity.setCustomLegalText(r.customLegalText() == null ? "" : r.customLegalText());
        entity.setPaymentMethodVatRulesJson(resolvePaymentRulesJson(r));
        entity.setCountryVatRulesJson(resolveCountryRulesJson(r));
        entity.setCurrencyLabel(r.currencyLabel());
        entity.setThankYouMessage(r.thankYouMessage());
    }

    private void applyDigitalSignatureMetadata(InvoicePdfConfig entity) {
        if (!Boolean.TRUE.equals(entity.getShowSignature())) {
            entity.setSignatureSignedBy("");
            entity.setSignatureSignedAt(null);
            return;
        }
        User admin = storeSecurityService.currentUser();
        String fullName = (nullToEmpty(admin.getPrenom()) + " " + nullToEmpty(admin.getNom())).trim();
        String signer = fullName.isBlank() ? admin.getEmail() : fullName;
        entity.setSignatureSignedBy(signer);
        entity.setSignatureSignedAt(LocalDateTime.now());
    }

    private InvoicePdfSettingsResponse toResponse(InvoicePdfConfig e) {
        return new InvoicePdfSettingsResponse(
                e.getVatRatePercent(),
                nullToEmpty(e.getMode()),
                e.getCompanyName(),
                e.getCompanyLine1(),
                e.getCompanyLine2(),
                e.getCompanyWebsite(),
                e.getMatriculeFiscal(),
                e.getCompanyEmail(),
                e.getCompanyPhone(),
                e.getLogoClasspath(),
                e.getSignatureImageClasspath(),
                e.getStampImageClasspath(),
                e.getInvoicePrefix(),
                e.getSignatureText(),
                e.getSignatureDataUrl(),
                e.getSignatureSignedBy(),
                e.getSignatureSignedAt(),
                e.getDefaultPaymentLabel(),
                e.getShowVatBreakdown(),
                e.getShowCompanyLogo(),
                e.getShowSignature(),
                e.getShowLegalNote(),
                e.getShowPaymentDetails(),
                e.getFooterNotes(),
                e.getCustomLegalText(),
                parsePaymentRules(e.getPaymentMethodVatRulesJson()),
                parseCountryRules(e.getCountryVatRulesJson()),
                e.getPaymentMethodVatRulesJson(),
                e.getCountryVatRulesJson(),
                e.getCurrencyLabel(),
                e.getThankYouMessage()
        );
    }

    private InvoicePdfResolved toResolved(InvoicePdfConfig e) {
        return new InvoicePdfResolved(
                e.getVatRatePercent(),
                nullToEmpty(e.getMode()),
                e.getCompanyName(),
                nullToEmpty(e.getCompanyLine1()),
                nullToEmpty(e.getCompanyLine2()),
                nullToEmpty(e.getCompanyWebsite()),
                nullToEmpty(e.getMatriculeFiscal()),
                nullToEmpty(e.getCompanyEmail()),
                nullToEmpty(e.getCompanyPhone()),
                nullToEmpty(e.getLogoClasspath()),
                nullToEmpty(e.getSignatureImageClasspath()),
                nullToEmpty(e.getStampImageClasspath()),
                nullToEmpty(e.getInvoicePrefix()),
                nullToEmpty(e.getSignatureText()),
                nullToEmpty(e.getSignatureDataUrl()),
                nullToEmpty(e.getSignatureSignedBy()),
                e.getSignatureSignedAt(),
                nullToEmpty(e.getDefaultPaymentLabel()),
                nullToEmpty(e.getPaymentMethodVatRulesJson()),
                nullToEmpty(e.getCountryVatRulesJson()),
                parsePaymentRules(e.getPaymentMethodVatRulesJson()),
                parseCountryRules(e.getCountryVatRulesJson()),
                Boolean.TRUE.equals(e.getShowVatBreakdown()),
                Boolean.TRUE.equals(e.getShowCompanyLogo()),
                Boolean.TRUE.equals(e.getShowSignature()),
                Boolean.TRUE.equals(e.getShowLegalNote()),
                Boolean.TRUE.equals(e.getShowPaymentDetails()),
                nullToEmpty(e.getFooterNotes()),
                nullToEmpty(e.getCustomLegalText()),
                e.getCurrencyLabel(),
                e.getThankYouMessage()
        );
    }

    private String normalizeSignatureDataUrl(String dataUrl) {
        String trimmed = nullToEmpty(dataUrl).trim();
        if (trimmed.isEmpty()) {
            return "";
        }
        if (!trimmed.startsWith("data:image/") || !trimmed.contains(";base64,")) {
            return "";
        }
        if (trimmed.length() > SIGNATURE_DATA_URL_MAX_CHARS) {
            return "";
        }
        return trimmed;
    }

    private String storeInvoiceAsset(MultipartFile file, String prefix) {
        String original = file.getOriginalFilename();
        String safeOriginal = (original == null || original.isBlank())
                ? "image.png"
                : original.replaceAll("[^a-zA-Z0-9._-]", "_");
        String extension = safeOriginal.contains(".")
                ? safeOriginal.substring(safeOriginal.lastIndexOf('.'))
                : ".png";
        String fileName = prefix + "-" + UUID.randomUUID() + extension;
        Path target = uploadPaths.getInvoiceAssetsDirectory().resolve(fileName).normalize();
        if (!target.startsWith(uploadPaths.getInvoiceAssetsDirectory())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid logo path");
        }
        try {
            Files.write(target, file.getBytes());
            return "invoice-assets/" + fileName;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store logo image");
        }
    }

    private void deleteUploadedAssetIfExists(String relativePath) {
        if (relativePath == null || relativePath.isBlank() || !relativePath.startsWith("invoice-assets/")) {
            return;
        }
        try {
            Path target = uploadPaths.getRoot().resolve(relativePath).normalize();
            if (target.startsWith(uploadPaths.getInvoiceAssetsDirectory())) {
                Files.deleteIfExists(target);
            }
        } catch (Exception ignored) {
        }
    }

    private String resolvePaymentRulesJson(InvoicePdfSettingsRequest r) {
        if (r.paymentVatRules() != null) {
            return serializePaymentRules(r.paymentVatRules());
        }
        return r.paymentMethodVatRulesJson() == null ? "" : r.paymentMethodVatRulesJson();
    }

    private String resolveCountryRulesJson(InvoicePdfSettingsRequest r) {
        if (r.countryVatRules() != null) {
            return serializeCountryRules(r.countryVatRules());
        }
        return r.countryVatRulesJson() == null ? "" : r.countryVatRulesJson();
    }

    private String serializePaymentRules(List<InvoicePaymentVatRuleDto> rules) {
        try {
            return objectMapper.writeValueAsString(rules == null ? List.of() : rules);
        } catch (Exception e) {
            return "[]";
        }
    }

    private String serializeCountryRules(List<InvoiceCountryVatRuleDto> rules) {
        try {
            return objectMapper.writeValueAsString(rules == null ? List.of() : rules);
        } catch (Exception e) {
            return "[]";
        }
    }

    private List<InvoicePaymentVatRuleDto> parsePaymentRules(String json) {
        if (json == null || json.isBlank()) {
            return defaultPaymentRules();
        }
        try {
            if (json.trim().startsWith("{")) {
                Map<String, Number> raw = objectMapper.readValue(json, new TypeReference<Map<String, Number>>() {});
                List<InvoicePaymentVatRuleDto> out = new ArrayList<>();
                for (Map.Entry<String, Number> entry : raw.entrySet()) {
                    try {
                        PaymentMethod method = PaymentMethod.valueOf(entry.getKey().toUpperCase(Locale.ROOT));
                        out.add(new InvoicePaymentVatRuleDto(
                                method,
                                BigDecimal.valueOf(entry.getValue().doubleValue()),
                                method.name(),
                                true
                        ));
                    } catch (Exception ignored) {
                    }
                }
                return out;
            }
            List<InvoicePaymentVatRuleDto> parsed = objectMapper.readValue(
                    json, new TypeReference<List<InvoicePaymentVatRuleDto>>() {}
            );
            return parsed == null ? List.of() : parsed;
        } catch (Exception ignored) {
            return defaultPaymentRules();
        }
    }

    private List<InvoiceCountryVatRuleDto> parseCountryRules(String json) {
        if (json == null || json.isBlank()) {
            return defaultCountryRules();
        }
        try {
            if (json.trim().startsWith("{")) {
                Map<String, Number> raw = objectMapper.readValue(json, new TypeReference<Map<String, Number>>() {});
                List<InvoiceCountryVatRuleDto> out = new ArrayList<>();
                for (Map.Entry<String, Number> entry : raw.entrySet()) {
                    out.add(new InvoiceCountryVatRuleDto(
                            entry.getKey().toUpperCase(Locale.ROOT),
                            BigDecimal.valueOf(entry.getValue().doubleValue()),
                            entry.getKey().toUpperCase(Locale.ROOT),
                            true
                    ));
                }
                return out;
            }
            List<InvoiceCountryVatRuleDto> parsed = objectMapper.readValue(
                    json, new TypeReference<List<InvoiceCountryVatRuleDto>>() {}
            );
            return parsed == null ? List.of() : parsed;
        } catch (Exception ignored) {
            return defaultCountryRules();
        }
    }

    private List<InvoicePaymentVatRuleDto> defaultPaymentRules() {
        return List.of(
                new InvoicePaymentVatRuleDto(PaymentMethod.CASH, BigDecimal.valueOf(19), "Cash", true),
                new InvoicePaymentVatRuleDto(PaymentMethod.STRIPE, BigDecimal.valueOf(19), "Stripe", true),
                new InvoicePaymentVatRuleDto(PaymentMethod.PAYPAL, BigDecimal.valueOf(19), "PayPal", true),
                new InvoicePaymentVatRuleDto(PaymentMethod.BANK_TRANSFER, BigDecimal.valueOf(19), "Bank Transfer", true),
                new InvoicePaymentVatRuleDto(PaymentMethod.OFFLINE, BigDecimal.valueOf(19), "Offline", true)
        );
    }

    private List<InvoiceCountryVatRuleDto> defaultCountryRules() {
        return List.of(
                new InvoiceCountryVatRuleDto("TN", BigDecimal.valueOf(19), "Tunisia", true),
                new InvoiceCountryVatRuleDto("FR", BigDecimal.valueOf(20), "France", true)
        );
    }
}
