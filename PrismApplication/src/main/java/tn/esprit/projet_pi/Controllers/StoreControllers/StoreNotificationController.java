package tn.esprit.projet_pi.Controllers.StoreControllers;

import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.StoreDto.notification.StoreNotificationResponse;
import tn.esprit.projet_pi.DTO.StoreDto.notification.StoreUnreadCountResponse;
import tn.esprit.projet_pi.Services.StoreServices.StoreNotificationService;

import java.util.List;

@RestController
@RequestMapping("/api/store/notifications")
@CrossOrigin("*")
public class StoreNotificationController {

    private final StoreNotificationService storeNotificationService;

    public StoreNotificationController(StoreNotificationService storeNotificationService) {
        this.storeNotificationService = storeNotificationService;
    }

    @GetMapping("/me")
    public List<StoreNotificationResponse> listMine() {
        return storeNotificationService.listMine();
    }

    @GetMapping("/me/unread-count")
    public StoreUnreadCountResponse unreadCount() {
        return storeNotificationService.unreadCount();
    }

    @PutMapping("/me/{id}/read")
    public void markAsRead(@PathVariable Integer id) {
        storeNotificationService.markAsRead(id);
    }

    @PutMapping("/me/read-all")
    public void markAllAsRead() {
        storeNotificationService.markAllAsRead();
    }
}
