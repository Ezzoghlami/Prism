package tn.esprit.projet_pi.Controllers.StoreControllers;

import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.StoreDto.payment.*;
import tn.esprit.projet_pi.Services.StoreServices.PaymentService;
import tn.esprit.projet_pi.Services.StoreServices.SmsService;

@RestController
@RequestMapping("/api/payments")
@CrossOrigin("*")
public class PaymentController {

    private final PaymentService paymentService;
    private final SmsService smsService;

    public PaymentController(PaymentService paymentService, SmsService smsService) {
        this.paymentService = paymentService;
        this.smsService = smsService;
    }

    @GetMapping("/stripe/status")
    public StripeStatusResponse stripeStatus() {
        return paymentService.getStripeStatus();
    }

    @GetMapping("/twilio/status")
    public TwilioStatusResponse twilioStatus() {
        return smsService.getTwilioStatus();
    }

    @PostMapping("/stripe/create-checkout-session")
    public CreateCheckoutSessionResponse createCheckoutSession(@Valid @RequestBody CreateCheckoutSessionRequest req) {
        return paymentService.createStripeCheckoutSession(req);
    }

    @PostMapping(value = "/stripe/webhook", consumes = MediaType.APPLICATION_JSON_VALUE)
    public void webhook(@RequestBody String payload,
                        @RequestHeader(name = "Stripe-Signature", required = false) String sig) {
        paymentService.handleStripeWebhook(payload, sig);
    }

    @PostMapping("/stripe/confirm")
    public void confirm(@Valid @RequestBody StripeConfirmRequest req) {
        paymentService.confirmStripePayment(req);
    }

    @PostMapping("/simulate")
    public void simulate(@Valid @RequestBody SimulatePaymentRequest req) {
        paymentService.simulate(req);
    }
}
