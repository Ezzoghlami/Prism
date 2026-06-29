package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.StoreDto.order.AdminOrderListItemResponse;
import tn.esprit.projet_pi.DTO.StoreDto.order.AdminOrderLineResponse;
import tn.esprit.projet_pi.DTO.StoreDto.order.AdminOrderSummaryResponse;
import tn.esprit.projet_pi.DTO.StoreDto.order.OrderItemResponse;
import tn.esprit.projet_pi.DTO.StoreDto.order.OrderResponse;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.Commande;
import tn.esprit.projet_pi.Entities.StoreEntities.OrderItem;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;
import tn.esprit.projet_pi.Enums.StoreEnums.PaymentMethod;
import tn.esprit.projet_pi.Repositories.StoreRepositories.CommandeRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.OrderItemRepository;
import tn.esprit.projet_pi.Services.StoreServices.InvoicePdfConfigService;
import tn.esprit.projet_pi.Services.StoreServices.InvoiceService;
import tn.esprit.projet_pi.Services.StoreServices.OrderService;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class OrderServiceImpl implements OrderService {

    private final CommandeRepository commandeRepository;
    private final OrderItemRepository orderItemRepository;
    private final StoreSecurityService storeSecurityService;
    private final InvoiceService invoiceService;
    private final InvoicePdfConfigService invoicePdfConfigService;
    private final int adminMaxPageSize;

    public OrderServiceImpl(CommandeRepository commandeRepository,
                            OrderItemRepository orderItemRepository,
                            StoreSecurityService storeSecurityService,
                            InvoiceService invoiceService,
                            InvoicePdfConfigService invoicePdfConfigService,
                            @Value("${app.store.admin-orders.max-page-size:4}") int adminMaxPageSize) {
        this.commandeRepository = commandeRepository;
        this.orderItemRepository = orderItemRepository;
        this.storeSecurityService = storeSecurityService;
        this.invoiceService = invoiceService;
        this.invoicePdfConfigService = invoicePdfConfigService;
        this.adminMaxPageSize = Math.max(1, adminMaxPageSize);
    }

    @Override
    @Transactional
    public List<OrderResponse> listAll() {
        storeSecurityService.requireAdmin();
        return commandeRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    public OrderResponse getById(Integer id) {
        Commande c = commandeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        User current = storeSecurityService.currentUser();
        Long orderUserId = c.getUser() == null ? null : c.getUser().getId();
        if (current.getRole() != Role.ADMIN && (orderUserId == null || !orderUserId.equals(current.getId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed");
        }
        return toResponse(c);
    }

    @Override
    @Transactional
    public AdminOrderSummaryResponse getAdminById(Integer id) {
        storeSecurityService.requireAdmin();
        Commande c = commandeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        return toAdminSummary(c);
    }

    @Override
    @Transactional
    public List<OrderResponse> listMine() {
        User user = storeSecurityService.currentUser();
        return commandeRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public OrderResponse updateStatus(Integer id, OrderStatus status) {
        storeSecurityService.requireAdmin();
        if (status == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status is required");
        }
        Commande c = commandeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        c.setStatus(status);
        if (status == OrderStatus.PAID && (c.getInvoiceFileName() == null || c.getInvoiceFileName().isBlank())) {
            String invoice = invoiceService.generateInvoicePdf(c);
            c.setInvoiceFileName(invoice);
        }
        return toResponse(commandeRepository.save(c));
    }

    @Override
    @Transactional
    public ResponseEntity<Resource> getInvoice(Integer id, boolean asAttachment) {
        Commande c = commandeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        User current = storeSecurityService.currentUser();
        Long orderUserId = c.getUser() == null ? null : c.getUser().getId();
        if (current.getRole() != Role.ADMIN && (orderUserId == null || !orderUserId.equals(current.getId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed");
        }
        if (c.getInvoiceFileName() == null || c.getInvoiceFileName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not available");
        }
        Resource file = invoiceService.loadInvoice(c.getInvoiceFileName());
        String friendlyName = "invoice-" + id + ".pdf";
        String disposition = asAttachment ? "attachment" : "inline";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition + "; filename=\"" + friendlyName + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(file);
    }

    @Override
    @Transactional
    public Page<AdminOrderListItemResponse> searchAdminOrders(
            String q,
            OrderStatus orderStatus,
            String paymentStatus,
            String paymentMethod,
            String fromDate,
            String toDate,
            Double minTotal,
            Double maxTotal,
            Pageable pageable
    ) {
        storeSecurityService.requireAdmin();
        LocalDateTime from = parseDateStart(fromDate);
        LocalDateTime to = parseDateEnd(toDate);
        String normalizedPaymentStatus = parsePaymentStatus(paymentStatus);
        int safeSize = Math.min(Math.max(1, pageable.getPageSize()), adminMaxPageSize);
        Pageable stablePageable = PageRequest.of(
                pageable.getPageNumber(),
                safeSize,
                Sort.by(
                        Sort.Order.desc("createdAt"),
                        Sort.Order.desc("id")
                )
        );
        Page<Commande> page = commandeRepository.searchAdminOrders(
                normalize(q),
                orderStatus,
                normalizedPaymentStatus,
                OrderStatus.PAID,
                parsePaymentMethod(paymentMethod),
                from,
                to,
                minTotal == null ? null : minTotal.floatValue(),
                maxTotal == null ? null : maxTotal.floatValue(),
                stablePageable
        );
        return page.map(this::toAdminListItem);
    }

    private OrderResponse toResponse(Commande c) {
        List<OrderItem> items = orderItemRepository.findByCommandeId(c.getId());
        List<OrderItemResponse> lineItems = items.stream()
                .map(i -> new OrderItemResponse(
                        i.getId(),
                        i.getProduit() == null ? null : i.getProduit().getId(),
                        i.getLibelle(),
                        i.getPrix(),
                        i.getQuantite()
                ))
                .toList();

        return new OrderResponse(
                c.getId(),
                c.getTotal(),
                c.getStatus(),
                c.getCreatedAt(),
                c.getFirstname(),
                c.getLastname(),
                c.getEmail(),
                c.getTel(),
                c.getCity(),
                c.getAdresse(),
                c.getPaymentMethod(),
                lineItems,
                c.getInvoiceFileName()
        );
    }

    private AdminOrderSummaryResponse toAdminSummary(Commande c) {
        String paymentMethod = c.getPaymentMethod() == null ? PaymentMethod.OFFLINE.name() : c.getPaymentMethod().name();
        String paymentStatus = c.getStatus() == OrderStatus.PAID ? "PAID" : "PENDING";
        BigDecimal vatRate = c.getInvoiceVatOverridePercent() != null
                ? c.getInvoiceVatOverridePercent()
                : invoicePdfConfigService.resolveVatRateFor(paymentMethod, c.getCountryCode());
        List<OrderItem> items = orderItemRepository.findByCommandeId(c.getId());

        List<AdminOrderLineResponse> lines = items.stream()
                .map(i -> toAdminLine(i, vatRate))
                .toList();

        BigDecimal subtotalHt = BigDecimal.ZERO;
        BigDecimal totalTva = BigDecimal.ZERO;
        BigDecimal totalTtc = BigDecimal.ZERO;
        for (AdminOrderLineResponse line : lines) {
            BigDecimal qty = BigDecimal.valueOf(line.quantite());
            subtotalHt = subtotalHt.add(BigDecimal.valueOf(line.unitPriceHt()).multiply(qty));
            totalTva = totalTva.add(BigDecimal.valueOf(line.unitPriceTva()).multiply(qty));
            totalTtc = totalTtc.add(BigDecimal.valueOf(line.lineTotalTtc()));
        }
        subtotalHt = subtotalHt.setScale(3, RoundingMode.HALF_UP);
        totalTva = totalTva.setScale(3, RoundingMode.HALF_UP);
        totalTtc = totalTtc.setScale(3, RoundingMode.HALF_UP);

        return new AdminOrderSummaryResponse(
                c.getId(),
                (safe(c.getFirstname()) + " " + safe(c.getLastname())).trim(),
                safe(c.getEmail()),
                safe(c.getTel()),
                safe(c.getCity()),
                safe(c.getAdresse()),
                c.getCreatedAt(),
                c.getStatus(),
                paymentStatus,
                paymentMethod,
                totalTtc.doubleValue(),
                subtotalHt.doubleValue(),
                totalTva.doubleValue(),
                c.getInvoiceFileName() != null && !c.getInvoiceFileName().isBlank(),
                c.getInvoiceFileName(),
                lines
        );
    }

    private AdminOrderListItemResponse toAdminListItem(Commande c) {
        String paymentMethod = c.getPaymentMethod() == null ? PaymentMethod.OFFLINE.name() : c.getPaymentMethod().name();
        String paymentStatus = c.getStatus() == OrderStatus.PAID ? "PAID" : "PENDING";
        return new AdminOrderListItemResponse(
                c.getId(),
                (safe(c.getFirstname()) + " " + safe(c.getLastname())).trim(),
                safe(c.getEmail()),
                safe(c.getTel()),
                safe(c.getCity()),
                safe(c.getAdresse()),
                c.getCreatedAt(),
                c.getStatus(),
                paymentStatus,
                paymentMethod,
                c.getTotal(),
                c.getInvoiceFileName() != null && !c.getInvoiceFileName().isBlank(),
                c.getInvoiceFileName()
        );
    }

    private AdminOrderLineResponse toAdminLine(OrderItem item, BigDecimal vatRatePercent) {
        BigDecimal unitTtc = BigDecimal.valueOf(item.getPrix()).setScale(3, RoundingMode.HALF_UP);
        BigDecimal rate = vatRatePercent.divide(BigDecimal.valueOf(100), 8, RoundingMode.HALF_UP);
        BigDecimal unitHt = unitTtc.divide(BigDecimal.ONE.add(rate), 3, RoundingMode.HALF_UP);
        BigDecimal unitTva = unitTtc.subtract(unitHt).setScale(3, RoundingMode.HALF_UP);
        BigDecimal lineTotalTtc = unitTtc.multiply(BigDecimal.valueOf(item.getQuantite())).setScale(3, RoundingMode.HALF_UP);
        return new AdminOrderLineResponse(
                item.getId(),
                item.getProduit() == null ? null : item.getProduit().getId(),
                item.getLibelle(),
                unitHt.doubleValue(),
                unitTva.doubleValue(),
                unitTtc.doubleValue(),
                item.getQuantite(),
                lineTotalTtc.doubleValue(),
                vatRatePercent.doubleValue()
        );
    }

    private static LocalDateTime parseDateStart(String date) {
        if (date == null || date.isBlank()) {
            return null;
        }
        return LocalDate.parse(date).atStartOfDay();
    }

    private static LocalDateTime parseDateEnd(String date) {
        if (date == null || date.isBlank()) {
            return null;
        }
        return LocalDate.parse(date).atTime(23, 59, 59);
    }

    private static String safe(String value) {
        return value == null ? "" : value;
    }

    private static String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private static PaymentMethod parsePaymentMethod(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return PaymentMethod.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown paymentMethod: " + value);
        }
    }

    private static String parsePaymentStatus(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String normalized = value.trim().toUpperCase();
        if (!"PAID".equals(normalized) && !"PENDING".equals(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown paymentStatus: " + value);
        }
        return normalized;
    }
}
