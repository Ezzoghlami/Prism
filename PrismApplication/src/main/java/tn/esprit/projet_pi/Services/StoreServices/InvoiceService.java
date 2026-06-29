package tn.esprit.projet_pi.Services.StoreServices;

import org.springframework.core.io.Resource;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfSettingsRequest;
import tn.esprit.projet_pi.Entities.StoreEntities.Commande;

public interface InvoiceService {
    String generateInvoicePdf(Commande order);
    byte[] generatePreviewPdf(InvoicePdfSettingsRequest draft);
    Resource loadInvoice(String fileName);
}
