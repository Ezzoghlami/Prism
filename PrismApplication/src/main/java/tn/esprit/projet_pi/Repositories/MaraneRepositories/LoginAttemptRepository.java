package tn.esprit.projet_pi.Repositories.MaraneRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.MaraneEntities.LoginAttempt;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface LoginAttemptRepository extends JpaRepository<LoginAttempt, Long> {

        // Tentatives échouées par email dans une fenêtre de temps
        @Query("SELECT COUNT(a) FROM LoginAttempt a WHERE a.email = :email " +
                        "AND a.status = 'FAILURE' AND a.attemptTime >= :since")
        long countFailedAttemptsByEmailSince(@Param("email") String email,
                        @Param("since") LocalDateTime since);

        // Tentatives échouées par IP dans une fenêtre de temps
        @Query("SELECT COUNT(a) FROM LoginAttempt a WHERE a.ipAddress = :ip " +
                        "AND a.status = 'FAILURE' AND a.attemptTime >= :since")
        long countFailedAttemptsByIpSince(@Param("ip") String ip,
                        @Param("since") LocalDateTime since);

        // Dernières tentatives par email (pour audit)
        List<LoginAttempt> findTop10ByEmailOrderByAttemptTimeDesc(String email);

        // Historique complet par email
        List<LoginAttempt> findByEmailOrderByAttemptTimeDesc(String email);

        // ✅ NOUVEAU — Tout l'historique par email (pour compter les échecs consécutifs)
        @Query("SELECT a FROM LoginAttempt a WHERE a.email = :email ORDER BY a.attemptTime DESC")
        List<LoginAttempt> findAllByEmailOrderByAttemptTimeDesc(@Param("email") String email);

        // ✅ NOUVEAU — Tout l'historique par IP (pour compter les échecs consécutifs par
        // IP)
        @Query("SELECT a FROM LoginAttempt a WHERE a.ipAddress = :ipAddress ORDER BY a.attemptTime DESC")
        List<LoginAttempt> findAllByIpAddressOrderByAttemptTimeDesc(@Param("ipAddress") String ipAddress);

        // Tentatives récentes par IP (détection d'attaques distribuées)
        @Query("SELECT a.email, COUNT(a) as cnt FROM LoginAttempt a " +
                        "WHERE a.ipAddress = :ip AND a.status = 'FAILURE' " +
                        "AND a.attemptTime >= :since GROUP BY a.email")
        List<Object[]> findDistinctEmailsFailedByIpSince(@Param("ip") String ip,
                        @Param("since") LocalDateTime since);

        // Suppression des anciennes tentatives (nettoyage)
        @Modifying
        @Query("DELETE FROM LoginAttempt a WHERE a.attemptTime < :before")
        void deleteOlderThan(@Param("before") LocalDateTime before);

        // Détection credential stuffing: beaucoup d'emails différents depuis même IP
        @Query("SELECT COUNT(DISTINCT a.email) FROM LoginAttempt a " +
                        "WHERE a.ipAddress = :ip AND a.status = 'FAILURE' " +
                        "AND a.attemptTime >= :since")
        long countDistinctEmailsFailedByIpSince(@Param("ip") String ip,
                        @Param("since") LocalDateTime since);
}