package tn.esprit.projet_pi.DTO.StoreDto.order;

import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;
import tn.esprit.projet_pi.Enums.StoreEnums.PaymentMethod;

import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Integer id,
        float total,
        OrderStatus status,
        LocalDateTime createdAt,
        String firstname,
        String lastname,
        String email,
        String tel,
        String city,
        String adresse,
        PaymentMethod paymentMethod,
        List<OrderItemResponse> items,
        String invoiceFileName
) {
}
