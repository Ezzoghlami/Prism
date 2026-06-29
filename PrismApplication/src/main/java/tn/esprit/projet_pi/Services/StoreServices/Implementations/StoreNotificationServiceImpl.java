package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import tn.esprit.projet_pi.DTO.StoreDto.notification.StoreNotificationResponse;
import tn.esprit.projet_pi.DTO.StoreDto.notification.StoreUnreadCountResponse;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.StoreNotification;
import tn.esprit.projet_pi.Repositories.StoreRepositories.StoreNotificationRepository;
import tn.esprit.projet_pi.Services.StoreServices.StoreNotificationService;

import java.util.List;

@Service
public class StoreNotificationServiceImpl implements StoreNotificationService {

    private final StoreNotificationRepository storeNotificationRepository;
    private final StoreSecurityService storeSecurityService;

    public StoreNotificationServiceImpl(
            StoreNotificationRepository storeNotificationRepository,
            StoreSecurityService storeSecurityService
    ) {
        this.storeNotificationRepository = storeNotificationRepository;
        this.storeSecurityService = storeSecurityService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<StoreNotificationResponse> listMine() {
        User me = storeSecurityService.currentUser();
        return storeNotificationRepository.findByRecipientIdOrderByCreatedAtDesc(me.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public StoreUnreadCountResponse unreadCount() {
        User me = storeSecurityService.currentUser();
        return new StoreUnreadCountResponse(storeNotificationRepository.countByRecipientIdAndIsReadFalse(me.getId()));
    }

    @Override
    @Transactional
    public void markAsRead(Integer id) {
        User me = storeSecurityService.currentUser();
        StoreNotification row = storeNotificationRepository.findByIdAndRecipientId(id, me.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found."));
        if (!row.isRead()) {
            row.setRead(true);
            storeNotificationRepository.save(row);
        }
    }

    @Override
    @Transactional
    public void markAllAsRead() {
        User me = storeSecurityService.currentUser();
        List<StoreNotification> rows = storeNotificationRepository.findByRecipientIdOrderByCreatedAtDesc(me.getId());
        boolean dirty = false;
        for (StoreNotification row : rows) {
            if (!row.isRead()) {
                row.setRead(true);
                dirty = true;
            }
        }
        if (dirty) {
            storeNotificationRepository.saveAll(rows);
        }
    }

    @Override
    @Transactional
    public void notifyUser(User recipient, String title, String message, String type, Integer proposalId, Integer orderId) {
        if (recipient == null) {
            return;
        }
        StoreNotification row = StoreNotification.builder()
                .recipient(recipient)
                .title(title == null ? "Store Notification" : title)
                .message(message == null ? "" : message)
                .type(type == null ? "STORE" : type)
                .isRead(false)
                .proposalId(proposalId)
                .orderId(orderId)
                .build();
        storeNotificationRepository.save(row);
    }

    private StoreNotificationResponse toResponse(StoreNotification row) {
        return new StoreNotificationResponse(
                row.getId(),
                row.getTitle(),
                row.getMessage(),
                row.getType(),
                row.isRead(),
                row.getProposalId(),
                row.getOrderId(),
                row.getCreatedAt()
        );
    }
}
