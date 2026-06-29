package tn.esprit.projet_pi.Repositories.AdemRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.AdemEntities.LoginHistory;


import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface LoginHistoryRepository extends JpaRepository<LoginHistory, Long> {

    List<LoginHistory> findByUserIdAndLoginDateBetween(Long userId, LocalDateTime start, LocalDateTime end);

    @Query("SELECT COUNT(lh) FROM LoginHistory lh WHERE lh.userId = :userId AND lh.loginDate >= :start AND lh.loginDate <= :end")
    Long countLoginsInPeriod(@Param("userId") Long userId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
