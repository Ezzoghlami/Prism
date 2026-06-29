package tn.esprit.projet_pi.DTO.StoreDto.invoice;

import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;

import java.time.LocalDateTime;

public record InvoiceOrderSnapshot(
        Integer id,
        LocalDateTime createdAt,
        OrderStatus status,
        String firstname,
        String lastname,
        String email,
        String tel,
        String adresse,
        String city,
        float total,
        String paymentMethod,
        String paymentStatus
) {
}
