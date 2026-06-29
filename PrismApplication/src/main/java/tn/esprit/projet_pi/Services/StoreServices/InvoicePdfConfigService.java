package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfResolved;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfSettingsRequest;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfSettingsResponse;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;

public interface InvoicePdfConfigService {
    InvoicePdfSettingsResponse getSettings();
    InvoicePdfSettingsResponse updateSettings(InvoicePdfSettingsRequest request);
    InvoicePdfSettingsResponse uploadCompanyLogo(MultipartFile file);
    InvoicePdfSettingsResponse removeCompanyLogo();
    InvoicePdfResolved resolveForGeneration();
    InvoicePdfResolved resolveFromDraft(InvoicePdfSettingsRequest request);
    BigDecimal resolveVatRateFor(String paymentMethod, String countryCode);
}
