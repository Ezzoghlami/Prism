package tn.esprit.projet_pi.DTO.StoreDto.payment;

public record CreateCheckoutSessionResponse(
        String sessionId,
        String url
) {
}
