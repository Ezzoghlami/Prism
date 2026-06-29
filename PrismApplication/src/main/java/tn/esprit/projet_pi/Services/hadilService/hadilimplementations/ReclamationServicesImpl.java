package tn.esprit.projet_pi.Services.hadilService.hadilimplementations;
import jakarta.transaction.Transactional;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.hadilEnums.GradeStatus;
import tn.esprit.projet_pi.Enums.hadilEnums.ReclamationStatus;

import tn.esprit.projet_pi.Entities.hadilEntity.Grade;
import tn.esprit.projet_pi.Entities.hadilEntity.Reclamation;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;

import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.hadilRepository.GradeRepository;
import tn.esprit.projet_pi.Repositories.hadilRepository.ReclamationRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableSlotRepository;
import tn.esprit.projet_pi.Services.hadilService.hadilInterfaces.IReclamationServices;


import java.time.LocalDateTime;
import java.util.List;

@AllArgsConstructor
@Service
public class ReclamationServicesImpl implements IReclamationServices {

    ReclamationRepository reclamationRepository;
    GradeRepository gradeRepository;
    TimetableSlotRepository timetableSlotRepository;
    UserRepository userRepository;

    @Override
    public List<Reclamation> retriveAllReclamations() {
        return reclamationRepository.findAll();
    }

    @Override
    @Transactional
    public Reclamation addReclamation(Reclamation reclamation) {
        // Verify double reclamation PENDING on same grade
        boolean alreadyExists = reclamationRepository
            .findByStudentId(reclamation.getStudent().getId())
            .stream()
            .anyMatch(r -> r.getGrade() != null && r.getGrade().getIdGrade()
                .equals(reclamation.getGrade().getIdGrade())
                && r.getReclamationStatus() == ReclamationStatus.PENDING);

        if (alreadyExists) {
            throw new RuntimeException(
                "You already have a pending reclamation for this grade."
            );
        }

        reclamation.setSubmittedAt(LocalDateTime.now());
        reclamation.setReclamationStatus(ReclamationStatus.PENDING);
        return reclamationRepository.save(reclamation);
    }

    @Override
    public Reclamation updateReclamation(Reclamation reclamation) {
        Reclamation existing = reclamationRepository.findById(reclamation.getIdReclamation())
                .orElseThrow(() -> new RuntimeException("Reclamation not found"));

        // Rule: Only allow student modification if STLL PENDING
        if (existing.getReclamationStatus() != ReclamationStatus.PENDING && existing.getReclamationStatus() != null) {
            throw new RuntimeException("Cannot modify reclamation that is already being processed or resolved.");
        }

        existing.setDescription(reclamation.getDescription());
        return reclamationRepository.save(existing);
    }

    @Override
    public Reclamation retriveReclamation(Long idReclamation) {
        return reclamationRepository.findById(idReclamation).orElse(null);
    }

    @Override
    public void deleteReclamation(Long idReclamation) {
        Reclamation existing = reclamationRepository.findById(idReclamation)
                .orElseThrow(() -> new RuntimeException("Reclamation not found"));

        // Rule: Only allow deletion if STILL PENDING
        if (existing.getReclamationStatus() != ReclamationStatus.PENDING && existing.getReclamationStatus() != null) {
            throw new RuntimeException("Cannot delete reclamation that is already being processed or resolved.");
        }

        reclamationRepository.deleteById(idReclamation);
    }

    @Override
    public List<Reclamation> getReclamationsByStudent(Long studentId) {
        return reclamationRepository.findByStudentId(studentId);
    }

    @Override
    public List<Reclamation> getReclamationsByTeacher(Long teacherId) {
        return reclamationRepository.findByTeacherId(teacherId);
    }

    @Override
    public List<Reclamation> getTeacherReclamationsByStatuses(Long teacherId, List<ReclamationStatus> statuses) {
        return reclamationRepository.findByTeacherIdAndReclamationStatusIn(teacherId, statuses);
    }

    @Override
    public List<Reclamation> getStudentReclamationsByStatuses(Long studentId, List<ReclamationStatus> statuses) {
        return reclamationRepository.findByStudentIdAndReclamationStatusIn(studentId, statuses);
    }

    @Override
    public Reclamation handleReclamation(Long reclamationId, Long teacherId, ReclamationStatus status, String comment, Float updatedScore) {
        Reclamation rec = reclamationRepository.findById(reclamationId)
                .orElseThrow(() -> new RuntimeException("Reclamation not found with id: " + reclamationId));

        User teacher = userRepository.findById(teacherId)
                .orElseThrow(() -> new RuntimeException("Teacher not found with id: " + teacherId));

        if (teacher.getRole() != Role.ENSEIGNANT) {
            throw new RuntimeException("User is not a teacher");
        }

        // Verify teacher is assigned to the exam's class
        Long schoolClassId = rec.getGrade().getExam().getSchoolClassId();
        checkTeacherAssignment(teacherId, schoolClassId);

        rec.setReclamationStatus(status);
        rec.setTeacherComment(comment);
        rec.setResolvedAt(LocalDateTime.now());

        if (status == ReclamationStatus.ACCEPTED && updatedScore != null) {
            Grade grade = rec.getGrade();
            grade.setScore(updatedScore);
            grade.setStatus(updatedScore >= 10 ? GradeStatus.PASSED : GradeStatus.FAILED);
            gradeRepository.save(grade);
        }

        return reclamationRepository.save(rec);
    }

    private void checkTeacherAssignment(Long teacherId, Long schoolClassId) {
        List<TimetableSlot> slots = timetableSlotRepository.findByTeacherId(teacherId);
        boolean isAssigned = slots.stream()
                .filter(slot -> slot != null && slot.getTimetable() != null && slot.getTimetable().getSchoolClass() != null)
                .anyMatch(slot -> slot.getTimetable().getSchoolClass().getId().equals(schoolClassId));

        if (!isAssigned) {
            throw new RuntimeException("Teacher not assigned to this class");
    }}

    @Override
    public List<Reclamation> getTeacherReclamationsByClass(Long teacherId, Long schoolClassId) {
        return reclamationRepository.findByTeacherIdAndGrade_Exam_SchoolClassId(teacherId, schoolClassId);
    }

    @Override
    public List<Reclamation> getTeacherPendingReclamationsByClass(Long teacherId, Long schoolClassId) {
        return reclamationRepository.findByTeacherIdAndGrade_Exam_SchoolClassIdAndReclamationStatusIn(
            teacherId, schoolClassId, List.of(ReclamationStatus.PENDING, ReclamationStatus.IN_PROGRESS));
    }
}