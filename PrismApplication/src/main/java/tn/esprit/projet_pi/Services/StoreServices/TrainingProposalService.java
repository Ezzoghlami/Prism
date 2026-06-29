package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.DTO.StoreDto.training.*;
import tn.esprit.projet_pi.Enums.StoreEnums.TrainingProposalStatus;

import java.util.List;

public interface TrainingProposalService {
    TrainingProposalResponse createForTeacher(TrainingProposalRequest request);
    List<TrainingProposalResponse> listMine();
    TrainingProposalResponse updateMine(Integer id, TrainingProposalRequest request);
    void deleteMine(Integer id);
    List<TrainingProposalResponse> listForAdmin(TrainingProposalStatus status);
    TrainingProposalResponse approve(Integer id);
    TrainingProposalResponse reject(Integer id, TrainingRejectRequest request);
    TeacherTrainingDashboardResponse getMyDashboard();
}
