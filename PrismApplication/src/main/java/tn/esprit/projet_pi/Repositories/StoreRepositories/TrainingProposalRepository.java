package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.StoreEntities.TrainingProposal;
import tn.esprit.projet_pi.Enums.StoreEnums.TrainingProposalStatus;

import java.util.List;

public interface TrainingProposalRepository extends JpaRepository<TrainingProposal, Integer> {
    List<TrainingProposal> findByTeacherIdOrderByCreatedAtDesc(Long teacherId);
    List<TrainingProposal> findByStatusOrderByCreatedAtDesc(TrainingProposalStatus status);
    List<TrainingProposal> findAllByOrderByCreatedAtDesc();
}
