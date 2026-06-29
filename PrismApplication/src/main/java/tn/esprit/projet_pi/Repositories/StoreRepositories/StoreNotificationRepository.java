package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.StoreEntities.StoreNotification;

import java.util.List;
import java.util.Optional;

public interface StoreNotificationRepository extends JpaRepository<StoreNotification, Integer> {
    List<StoreNotification> findByRecipientIdOrderByCreatedAtDesc(Long recipientId);
    long countByRecipientIdAndIsReadFalse(Long recipientId);
    Optional<StoreNotification> findByIdAndRecipientId(Integer id, Long recipientId);
}
