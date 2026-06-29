package tn.esprit.projet_pi.DTO.StoreDto.order;

import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;

import java.time.LocalDateTime;

public record AdminOrderListItemResponse(
        Integer id,
        String customerName,
        String email,
        String tel,
        String city,
        String adresse,
        LocalDateTime createdAt,
        OrderStatus orderStatus,
        String paymentStatus,
        String paymentMethod,
        double totalTtc,
        boolean invoiceAvailable,
        String invoiceFileName
) {
}
