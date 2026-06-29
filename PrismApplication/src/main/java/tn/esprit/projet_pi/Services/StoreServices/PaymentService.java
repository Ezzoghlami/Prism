package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.DTO.StoreDto.payment.CreateCheckoutSessionRequest;
import tn.esprit.projet_pi.DTO.StoreDto.payment.CreateCheckoutSessionResponse;
import tn.esprit.projet_pi.DTO.StoreDto.payment.SimulatePaymentRequest;
import tn.esprit.projet_pi.DTO.StoreDto.payment.StripeConfirmRequest;
import tn.esprit.projet_pi.DTO.StoreDto.payment.StripeStatusResponse;

public interface PaymentService {
    StripeStatusResponse getStripeStatus();
    CreateCheckoutSessionResponse createStripeCheckoutSession(CreateCheckoutSessionRequest req);
    void confirmStripePayment(StripeConfirmRequest req);
    void handleStripeWebhook(String payload, String signatureHeader);
    void simulate(SimulatePaymentRequest req);
}
