package tn.esprit.projet_pi.DTO.StoreDto.training;

public record TrainingBuyerResponse(
        Long buyerId,
        String fullName,
        String email,
        int quantity,
        double amount
) {
}
