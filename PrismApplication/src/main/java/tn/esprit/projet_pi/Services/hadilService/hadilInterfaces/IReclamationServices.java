package tn.esprit.projet_pi.Services.hadilService.hadilInterfaces;
import tn.esprit.projet_pi.Entities.hadilEntity.Reclamation;
import tn.esprit.projet_pi.Enums.hadilEnums.ReclamationStatus;
import java.util.List;

public interface IReclamationServices {
    List<Reclamation> retriveAllReclamations();
    Reclamation addReclamation(Reclamation reclamation);
    Reclamation updateReclamation(Reclamation reclamation);
    Reclamation retriveReclamation(Long idReclamation);
    void deleteReclamation(Long idReclamation);
    List<Reclamation> getReclamationsByStudent(Long studentId);
    List<Reclamation> getReclamationsByTeacher(Long teacherId);
    List<Reclamation> getTeacherReclamationsByStatuses(Long teacherId, List<ReclamationStatus> statuses);
    List<Reclamation> getStudentReclamationsByStatuses(Long studentId, List<ReclamationStatus> statuses);
    Reclamation handleReclamation(Long reclamationId, Long teacherId, ReclamationStatus status, String comment, Float updatedScore);
    List<Reclamation> getTeacherReclamationsByClass(Long teacherId, Long schoolClassId);
    List<Reclamation> getTeacherPendingReclamationsByClass(Long teacherId, Long schoolClassId);
}