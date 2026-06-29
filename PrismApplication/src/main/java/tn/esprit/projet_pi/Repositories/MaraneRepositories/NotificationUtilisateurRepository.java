package tn.esprit.projet_pi.Repositories.MaraneRepositories;

import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.MaraneEntities.NotificationUtilisateur;

import java.util.List;

@Repository
public interface NotificationUtilisateurRepository extends JpaRepository<NotificationUtilisateur, Long> {
    List<NotificationUtilisateur> findByUserIdOrderByDateEnvoiDesc(Long userId);

    @Modifying
    @Transactional
    @Query("DELETE FROM NotificationUtilisateur n WHERE n.user.id = :userId")
    void deleteByUserId(@Param("userId") Long userId);
}
