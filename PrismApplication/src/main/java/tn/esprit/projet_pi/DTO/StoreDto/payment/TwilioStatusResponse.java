package tn.esprit.projet_pi.DTO.StoreDto.payment;

public record TwilioStatusResponse(
        boolean enabled,
        String hint
) {
}
