package tn.esprit.projet_pi.Services.mohamedService;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.projet_pi.DTO.mohamedDto.AttendanceEntryDto;
import tn.esprit.projet_pi.DTO.mohamedDto.AttendanceRecordDto;
import tn.esprit.projet_pi.DTO.mohamedDto.AttendanceSubmitRequest;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.Attendance;
import tn.esprit.projet_pi.Entities.mohamedEntity.TeacherAttendanceSubmission;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Enums.mohamedEnums.AttendanceStatus;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.AttendanceRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TeacherAttendanceSubmissionRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableSlotRepository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRepository attendanceRepo;
    private final TeacherAttendanceSubmissionRepository submissionRepo;
    private final TimetableSlotRepository slotRepo;
    private final UserRepository userRepo;

    /**
     * Soumet la présence pour une séance à une date donnée.
     * Cette méthode enregistre la présence de chaque étudiant et crée un suivi pour le tableau de bord admin.
     */
    @Transactional
    public void submitAttendance(Long teacherId, AttendanceSubmitRequest request) {
        TimetableSlot slot = slotRepo.findById(request.getSlotId())
                .orElseThrow(() -> new RuntimeException("Slot not found: " + request.getSlotId()));

        User teacher = userRepo.findById(teacherId)
                .orElseThrow(() -> new RuntimeException("Teacher not found: " + teacherId));

        int presentCount = 0;
        int absentCount = 0;

        List<Attendance> attendancesToSave = new ArrayList<>();

        for (AttendanceEntryDto entry : request.getEntries()) {
            // Check if record already exists for this (student, slot, date)
            Optional<Attendance> existingOpt = attendanceRepo.findByStudentIdAndSlot_IdAndAttendanceDate(
                    entry.getStudentId(), request.getSlotId(), request.getAttendanceDate());
            
            Attendance attendance;
            if (existingOpt.isPresent()) {
                attendance = existingOpt.get(); // Update existing
            } else {
                attendance = new Attendance();
                attendance.setStudentId(entry.getStudentId());
                attendance.setStudentName(entry.getStudentName());
                attendance.setSlot(slot);
                attendance.setTeacherId(teacherId);
                attendance.setClassId(request.getClassId());
                attendance.setAttendanceDate(request.getAttendanceDate());
            }
            
            attendance.setStatus(entry.getStatus());
            attendancesToSave.add(attendance);

            if (entry.getStatus() == AttendanceStatus.PRESENT) {
                presentCount++;
            } else {
                absentCount++;
            }
        }
        
        attendanceRepo.saveAll(attendancesToSave);

        // Update or create the teacher submission record for the dashboard
        Optional<TeacherAttendanceSubmission> subOpt = submissionRepo.findByTeacherIdAndSlotIdAndSubmissionDate(
                teacherId, request.getSlotId(), request.getAttendanceDate());
        
        TeacherAttendanceSubmission submission;
        if (subOpt.isPresent()) {
            submission = subOpt.get();
        } else {
            submission = new TeacherAttendanceSubmission();
            submission.setTeacherId(teacherId);
            submission.setTeacherName(teacher.getNom() + " " + teacher.getPrenom());
            submission.setSlotId(request.getSlotId());
            submission.setClassId(request.getClassId());
            submission.setClassName(request.getClassName());
            submission.setSubmissionDate(request.getAttendanceDate());
        }
        
        submission.setStudentCount(request.getEntries().size());
        submission.setPresentCount(presentCount);
        submission.setAbsentCount(absentCount);
        
        submissionRepo.save(submission);
    }

    /**
     * Récupère les soumissions d'une date (pour l'admin dashboard)
     */
    public List<TeacherAttendanceSubmission> getSubmissionsByDate(LocalDate date) {
        return submissionRepo.findBySubmissionDate(date);
    }

    /**
     * Récupère la liste des étudiants avec leur statut pour une séance donnée
     */
    public List<AttendanceRecordDto> getAttendanceForSlotAndDate(Long slotId, LocalDate date) {
        return attendanceRepo.findDetailedBySlotAndDate(slotId, date).stream()
                .map(AttendanceRecordDto::fromEntity)
                .toList();
    }

    /**
     * Tous les enregistrements de présence d'une classe pour une journée (toutes séances).
     */
    public List<AttendanceRecordDto> getClassAttendanceForDate(Long classId, LocalDate date) {
        return attendanceRepo.findDetailedByClassAndDate(classId, date).stream()
                .map(AttendanceRecordDto::fromEntity)
                .toList();
    }

    /**
     * Historique des absences d'un étudiant (toutes séances marquées absent).
     */
    public List<AttendanceRecordDto> getStudentAbsences(Long studentId) {
        return attendanceRepo.findStudentAbsencesDetailed(studentId).stream()
                .map(AttendanceRecordDto::fromEntity)
                .toList();
    }
}
