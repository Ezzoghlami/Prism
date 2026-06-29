package tn.esprit.projet_pi.Controllers.StoreControllers;

import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfSettingsRequest;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfSettingsResponse;
import tn.esprit.projet_pi.Services.StoreServices.InvoicePdfConfigService;
import tn.esprit.projet_pi.Services.StoreServices.InvoiceService;
import tn.esprit.projet_pi.Services.StoreServices.Implementations.StoreSecurityService;

@RestController
@RequestMapping("/api/admin/invoice-pdf-settings")
@CrossOrigin("*")
public class AdminInvoicePdfController {

    private final InvoicePdfConfigService invoicePdfConfigService;
    private final InvoiceService invoiceService;
    private final StoreSecurityService storeSecurityService;

    public AdminInvoicePdfController(InvoicePdfConfigService invoicePdfConfigService,
                                     InvoiceService invoiceService,
                                     StoreSecurityService storeSecurityService) {
        this.invoicePdfConfigService = invoicePdfConfigService;
        this.invoiceService = invoiceService;
        this.storeSecurityService = storeSecurityService;
    }

    @GetMapping
    public InvoicePdfSettingsResponse getSettings() {
        storeSecurityService.requireAdmin();
        return invoicePdfConfigService.getSettings();
    }

    @PutMapping
    public InvoicePdfSettingsResponse updateSettings(@Valid @RequestBody InvoicePdfSettingsRequest request) {
        storeSecurityService.requireAdmin();
        return invoicePdfConfigService.updateSettings(request);
    }

    @PostMapping(value = "/assets/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public InvoicePdfSettingsResponse uploadLogo(@RequestPart("file") MultipartFile file) {
        storeSecurityService.requireAdmin();
        return invoicePdfConfigService.uploadCompanyLogo(file);
    }

    @DeleteMapping("/assets/logo")
    public InvoicePdfSettingsResponse removeLogo() {
        storeSecurityService.requireAdmin();
        return invoicePdfConfigService.removeCompanyLogo();
    }

    @PostMapping(value = "/preview", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> preview(@Valid @RequestBody InvoicePdfSettingsRequest request) {
        storeSecurityService.requireAdmin();
        byte[] pdf = invoiceService.generatePreviewPdf(request);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"invoice-preview.pdf\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
