package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.StoreEntities.StoreUserActivity;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface StoreUserActivityRepository extends JpaRepository<StoreUserActivity, Long> {
    Optional<StoreUserActivity> findByUserIdAndSessionId(Long userId, String sessionId);
    List<StoreUserActivity> findByLastSeenAtAfterOrderByLastSeenAtDesc(LocalDateTime lastSeenAt);
}
