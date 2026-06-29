package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.DTO.StoreDto.notification.StoreNotificationResponse;
import tn.esprit.projet_pi.DTO.StoreDto.notification.StoreUnreadCountResponse;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;

import java.util.List;

public interface StoreNotificationService {
    List<StoreNotificationResponse> listMine();
    StoreUnreadCountResponse unreadCount();
    void markAsRead(Integer id);
    void markAllAsRead();
    void notifyUser(User recipient, String title, String message, String type, Integer proposalId, Integer orderId);
}
