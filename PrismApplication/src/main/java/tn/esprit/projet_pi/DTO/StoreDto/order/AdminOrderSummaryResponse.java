package tn.esprit.projet_pi.DTO.StoreDto.order;

import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;

import java.time.LocalDateTime;
import java.util.List;

public record AdminOrderSummaryResponse(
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
        double subtotalHt,
        double totalTva,
        boolean invoiceAvailable,
        String invoiceFileName,
        List<AdminOrderLineResponse> items
) {
}
