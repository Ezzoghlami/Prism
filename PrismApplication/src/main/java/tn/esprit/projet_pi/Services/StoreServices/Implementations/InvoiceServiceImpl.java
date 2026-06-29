package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import tn.esprit.projet_pi.Config.MaraneConfig.ApplicationUploadPaths;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.*;
import tn.esprit.projet_pi.Entities.StoreEntities.Commande;
import tn.esprit.projet_pi.Entities.StoreEntities.OrderItem;
import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;
import tn.esprit.projet_pi.Enums.StoreEnums.PaymentMethod;
import tn.esprit.projet_pi.Repositories.StoreRepositories.OrderItemRepository;
import tn.esprit.projet_pi.Services.StoreServices.InvoicePdfConfigService;
import tn.esprit.projet_pi.Services.StoreServices.InvoiceService;

import java.io.ByteArrayOutputStream;
import java.io.FileOutputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class InvoiceServiceImpl implements InvoiceService {

    private final Path invoicesDir;
    private final OrderItemRepository orderItemRepository;
    private final InvoicePdfConfigService invoicePdfConfigService;

    public InvoiceServiceImpl(
            ApplicationUploadPaths applicationUploadPaths,
            OrderItemRepository orderItemRepository,
            InvoicePdfConfigService invoicePdfConfigService
    ) {
        this.invoicesDir = applicationUploadPaths.getInvoicesDirectory();
        this.orderItemRepository = orderItemRepository;
        this.invoicePdfConfigService = invoicePdfConfigService;
    }

    @Override
    public String generateInvoicePdf(Commande order) {
        if (order.getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order not persisted");
        }

        String fileName = "invoice-" + order.getId() + ".pdf";
        Path target = invoicesDir.resolve(fileName).normalize();
        if (!target.startsWith(invoicesDir)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid invoice path");
        }

        List<OrderItem> items = orderItemRepository.findByCommandeId(order.getId());
        InvoicePdfResolved cfg = invoicePdfConfigService.resolveForGeneration();
        InvoiceOrderSnapshot snap = toSnapshot(order);
        BigDecimal vatRate = order.getInvoiceVatOverridePercent() != null
                ? order.getInvoiceVatOverridePercent()
                : invoicePdfConfigService.resolveVatRateFor(snap.paymentMethod(), order.getCountryCode());
        List<InvoiceLineSnapshot> lines = items.stream()
                .map(it -> toLineSnapshot(it, vatRate))
                .toList();

        try (FileOutputStream fos = new FileOutputStream(target.toFile())) {
            InvoicePdfDocumentBuilder.writePdf(fos, snap, lines, cfg);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot generate invoice");
        }

        return fileName;
    }

    @Override
    public byte[] generatePreviewPdf(InvoicePdfSettingsRequest draft) {
        InvoicePdfResolved cfg = invoicePdfConfigService.resolveFromDraft(draft);
        InvoiceOrderSnapshot previewOrder = new InvoiceOrderSnapshot(
                0,
                LocalDateTime.now(),
                OrderStatus.PAID,
                "Jean",
                "Exemple",
                "client@exemple.tn",
                "+216 00 000 000",
                "Adresse de démonstration",
                "Tunis",
                157.5f,
                "STRIPE",
                "PAID"
        );
        BigDecimal vatRate = invoicePdfConfigService.resolveVatRateFor(previewOrder.paymentMethod(), "TN");
        List<InvoiceLineSnapshot> previewLines = List.of(
                toPreviewLine("Produit démonstration A", 2, 50.0, vatRate),
                toPreviewLine("Service démonstration B", 1, 57.5, vatRate)
        );
        try {
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            InvoicePdfDocumentBuilder.writePdf(bos, previewOrder, previewLines, cfg);
            return bos.toByteArray();
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot generate preview");
        }
    }

    private static InvoiceOrderSnapshot toSnapshot(Commande c) {
        return new InvoiceOrderSnapshot(
                c.getId(),
                c.getCreatedAt(),
                c.getStatus(),
                c.getFirstname(),
                c.getLastname(),
                c.getEmail(),
                c.getTel(),
                c.getAdresse(),
                c.getCity(),
                c.getTotal(),
                c.getPaymentMethod() == null ? PaymentMethod.OFFLINE.name() : c.getPaymentMethod().name(),
                c.getStatus() == OrderStatus.PAID ? "PAID" : "PENDING"
        );
    }

    private static InvoiceLineSnapshot toLineSnapshot(OrderItem item, BigDecimal vatRatePercent) {
        BigDecimal unitTtc = BigDecimal.valueOf(item.getPrix()).setScale(3, RoundingMode.HALF_UP);
        BigDecimal rate = vatRatePercent.divide(BigDecimal.valueOf(100), 8, RoundingMode.HALF_UP);
        BigDecimal unitHt = unitTtc.divide(BigDecimal.ONE.add(rate), 3, RoundingMode.HALF_UP);
        BigDecimal unitTva = unitTtc.subtract(unitHt).setScale(3, RoundingMode.HALF_UP);
        BigDecimal lineTotalTtc = unitTtc.multiply(BigDecimal.valueOf(item.getQuantite())).setScale(3, RoundingMode.HALF_UP);
        String label = item.getLibelle();
        if (label == null || label.isBlank()) {
            Integer productId = item.getProduit() != null ? item.getProduit().getId() : null;
            label = productId != null ? "Product #" + productId : "Product";
        }
        return new InvoiceLineSnapshot(
                label,
                item.getQuantite(),
                unitHt.doubleValue(),
                unitTva.doubleValue(),
                unitTtc.doubleValue(),
                lineTotalTtc.doubleValue(),
                vatRatePercent.doubleValue()
        );
    }

    private static InvoiceLineSnapshot toPreviewLine(String label, int qty, double unitTtc, BigDecimal vatRatePercent) {
        BigDecimal unitTtcBd = BigDecimal.valueOf(unitTtc).setScale(3, RoundingMode.HALF_UP);
        BigDecimal rate = vatRatePercent.divide(BigDecimal.valueOf(100), 8, RoundingMode.HALF_UP);
        BigDecimal unitHt = unitTtcBd.divide(BigDecimal.ONE.add(rate), 3, RoundingMode.HALF_UP);
        BigDecimal unitTva = unitTtcBd.subtract(unitHt).setScale(3, RoundingMode.HALF_UP);
        BigDecimal lineTotalTtc = unitTtcBd.multiply(BigDecimal.valueOf(qty)).setScale(3, RoundingMode.HALF_UP);
        return new InvoiceLineSnapshot(
                label,
                qty,
                unitHt.doubleValue(),
                unitTva.doubleValue(),
                unitTtcBd.doubleValue(),
                lineTotalTtc.doubleValue(),
                vatRatePercent.doubleValue()
        );
    }

    @Override
    public Resource loadInvoice(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File name required");
        }
        Path filePath = invoicesDir.resolve(fileName).normalize();
        if (!filePath.startsWith(invoicesDir)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file path");
        }
        if (!Files.exists(filePath)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found");
        }
        try {
            return new UrlResource(filePath.toUri());
        } catch (MalformedURLException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found");
        }
    }
}
