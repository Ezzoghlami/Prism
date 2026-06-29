package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import com.stripe.Stripe;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.checkout.Session;
import com.stripe.net.Webhook;
import com.stripe.param.checkout.SessionCreateParams;
import jakarta.transaction.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.StoreDto.payment.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.Commande;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;
import tn.esprit.projet_pi.Enums.StoreEnums.PaymentMethod;
import tn.esprit.projet_pi.Repositories.StoreRepositories.CommandeRepository;
import tn.esprit.projet_pi.Services.StoreServices.InvoiceService;
import tn.esprit.projet_pi.Services.StoreServices.PaymentService;
import tn.esprit.projet_pi.Services.StoreServices.SmsService;
import tn.esprit.projet_pi.Services.StoreServices.StoreEmailService;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Optional;

@Service
public class PaymentServiceImpl implements PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentServiceImpl.class);

    private final CommandeRepository commandeRepository;
    private final StoreEmailService storeEmailService;
    private final SmsService smsService;
    private final InvoiceService invoiceService;
    private final StoreSecurityService storeSecurityService;

    @Value("${stripe.enabled:false}")
    private boolean stripeEnabled;
    @Value("${stripe.secret-key:}")
    private String stripeSecretKey;
    @Value("${stripe.webhook-secret:}")
    private String webhookSecret;
    @Value("${stripe.success-url:}")
    private String successUrl;
    @Value("${stripe.cancel-url:}")
    private String cancelUrl;
    @Value("${stripe.checkout.currency:usd}")
    private String checkoutCurrency;

    public PaymentServiceImpl(
            CommandeRepository commandeRepository,
            StoreEmailService storeEmailService,
            SmsService smsService,
            InvoiceService invoiceService,
            StoreSecurityService storeSecurityService
    ) {
        this.commandeRepository = commandeRepository;
        this.storeEmailService = storeEmailService;
        this.smsService = smsService;
        this.invoiceService = invoiceService;
        this.storeSecurityService = storeSecurityService;
    }

    @Override
    public StripeStatusResponse getStripeStatus() {
        boolean ok = stripeEnabled && StringUtils.hasText(stripeSecretKey);
        String cur = checkoutCurrency != null ? checkoutCurrency.toLowerCase() : "usd";
        String hint = ok
                ? "Card payment via Stripe Checkout (" + cur.toUpperCase() + ")."
                : "Stripe is disabled or the secret key is missing.";
        return new StripeStatusResponse(ok, cur, hint);
    }

    @Override
    @Transactional
    public CreateCheckoutSessionResponse createStripeCheckoutSession(CreateCheckoutSessionRequest req) {
        Commande order = commandeRepository.findById(req.orderId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        assertOrderOwnerOrAdmin(order);

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order is not payable");
        }
        if (order.getPaymentMethod() != PaymentMethod.STRIPE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order payment method is not STRIPE");
        }
        if (!stripeEnabled) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stripe is disabled.");
        }
        if (!StringUtils.hasText(stripeSecretKey)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stripe secret key is missing.");
        }

        Stripe.apiKey = stripeSecretKey;
        String currency = checkoutCurrency != null ? checkoutCurrency.trim().toLowerCase() : "usd";
        long amountMinor = toStripeMinorUnits(order.getTotal(), currency);
        if (amountMinor <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid order amount for Stripe.");
        }

        SessionCreateParams params = SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .setSuccessUrl(successUrl + "?session_id={CHECKOUT_SESSION_ID}")
                .setCancelUrl(cancelUrl)
                .addLineItem(SessionCreateParams.LineItem.builder()
                        .setQuantity(1L)
                        .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                                .setCurrency(currency)
                                .setUnitAmount(amountMinor)
                                .setProductData(SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                        .setName("PRISM — Order #" + order.getId())
                                        .build())
                                .build())
                        .build())
                .putMetadata("orderId", String.valueOf(order.getId()))
                .build();

        try {
            Session session = Session.create(params);
            order.setStripeSessionId(session.getId());
            commandeRepository.save(order);
            return new CreateCheckoutSessionResponse(session.getId(), session.getUrl());
        } catch (StripeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stripe: " + e.getMessage());
        }
    }

    static long toStripeMinorUnits(float total, String currencyLower) {
        BigDecimal amount = BigDecimal.valueOf(total).setScale(2, RoundingMode.HALF_UP);
        int fractionDigits = 2;
        if ("jpy".equals(currencyLower) || "krw".equals(currencyLower) || "vnd".equals(currencyLower)) {
            fractionDigits = 0;
        }
        if (fractionDigits == 0) {
            return amount.setScale(0, RoundingMode.HALF_UP).longValue();
        }
        return amount.movePointRight(fractionDigits).setScale(0, RoundingMode.HALF_UP).longValue();
    }

    @Override
    @Transactional
    public void handleStripeWebhook(String payload, String signatureHeader) {
        if (!stripeEnabled) {
            return;
        }
        if (!StringUtils.hasText(webhookSecret)) {
            return;
        }
        if (!StringUtils.hasText(signatureHeader)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missing Stripe-Signature header");
        }

        Event event;
        try {
            event = Webhook.constructEvent(payload, signatureHeader, webhookSecret);
        } catch (SignatureVerificationException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Stripe signature");
        }
        if (!"checkout.session.completed".equals(event.getType())) {
            return;
        }

        Session session = (Session) event.getDataObjectDeserializer().getObject().orElse(null);
        if (session == null) {
            return;
        }

        Optional<Commande> opt = commandeRepository.findByStripeSessionId(session.getId());
        if (opt.isEmpty() || !"paid".equals(session.getPaymentStatus())) {
            return;
        }
        markPaid(opt.get());
    }

    @Override
    @Transactional
    public void confirmStripePayment(StripeConfirmRequest req) {
        if (!stripeEnabled) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stripe is disabled.");
        }
        if (!StringUtils.hasText(stripeSecretKey)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stripe secret key is missing.");
        }

        Stripe.apiKey = stripeSecretKey;
        Session session;
        try {
            session = Session.retrieve(req.sessionId());
        } catch (StripeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stripe: " + e.getMessage());
        }

        if (!"paid".equals(session.getPaymentStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment not confirmed by Stripe.");
        }

        Commande order = commandeRepository.findByStripeSessionId(session.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found for Stripe session"));
        assertOrderOwnerOrAdmin(order);
        markPaid(order);
    }

    @Override
    @Transactional
    public void simulate(SimulatePaymentRequest req) {
        Commande order = commandeRepository.findById(req.orderId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        assertOrderOwnerOrAdmin(order);

        if (!req.success()) {
            order.setStatus(OrderStatus.CANCELLED);
            commandeRepository.save(order);
            return;
        }
        markPaid(order);
    }

    private void markPaid(Commande order) {
        boolean transitionToPaid = order.getStatus() != OrderStatus.PAID;
        if (transitionToPaid) {
            order.setStatus(OrderStatus.PAID);
            if (order.getInvoiceFileName() == null || order.getInvoiceFileName().isBlank()) {
                String invoice = invoiceService.generateInvoicePdf(order);
                order.setInvoiceFileName(invoice);
            }
            commandeRepository.save(order);
            storeEmailService.sendOrderPaid(order);
        }

        if (!Boolean.TRUE.equals(order.getSmsPaidSent())) {
            if (smsService.sendOrderPaidSms(order)) {
                order.setSmsPaidSent(true);
                commandeRepository.save(order);
            }
        }
    }

    private void assertOrderOwnerOrAdmin(Commande order) {
        User current = storeSecurityService.currentUser();
        if (current.getRole() != Role.ADMIN && !order.getUser().getId().equals(current.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed");
        }
    }
}
