package tn.esprit.projet_pi.DTO.StoreDto.payment;

public record StripeStatusResponse(
        boolean enabled,
        String checkoutCurrency,
        String hint
) {
}
