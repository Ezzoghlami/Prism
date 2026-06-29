package tn.esprit.projet_pi.DTO.StoreDto.notification;

import java.time.LocalDateTime;

public record StoreNotificationResponse(
        Integer id,
        String title,
        String message,
        String type,
        boolean read,
        Integer proposalId,
        Integer orderId,
        LocalDateTime createdAt
) {
}
