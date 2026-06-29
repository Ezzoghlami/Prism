package tn.esprit.projet_pi.Controllers.mohamedController;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.mohamedDto.AttendanceRecordDto;
import tn.esprit.projet_pi.DTO.mohamedDto.AttendanceSubmitRequest;
import tn.esprit.projet_pi.Entities.mohamedEntity.TeacherAttendanceSubmission;
import tn.esprit.projet_pi.Services.mohamedService.AttendanceService;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AttendanceController {

    private final AttendanceService attendanceService;

    /**
     * POST /api/attendance/submit/{teacherId}
     * Teacher submits attendance for a specific slot and date.
     */
    @PostMapping("/submit/{teacherId}")
    public ResponseEntity<?> submitAttendance(
            @PathVariable Long teacherId,
            @RequestBody AttendanceSubmitRequest request) {
        
        attendanceService.submitAttendance(teacherId, request);
        return ResponseEntity.ok(java.util.Map.of("message", "Présence enregistrée avec succès"));
    }

    /**
     * GET /api/attendance/submissions?date=2024-05-10
     * Admin dashboard endpoint to track which teachers submitted attendance today.
     */
    @GetMapping("/submissions")
    public ResponseEntity<List<TeacherAttendanceSubmission>> getSubmissionsByDate(
            @RequestParam("date") String dateString) {
        LocalDate date = LocalDate.parse(dateString);
        return ResponseEntity.ok(attendanceService.getSubmissionsByDate(date));
    }

    /**
     * GET /api/attendance/slot/{slotId}?date=2024-05-10
     * Get attendance records for a specific slot on a specific date (to view or edit).
     */
    @GetMapping("/slot/{slotId}")
    public ResponseEntity<List<AttendanceRecordDto>> getAttendanceForSlot(
            @PathVariable Long slotId,
            @RequestParam("date") String dateString) {
        LocalDate date = LocalDate.parse(dateString);
        return ResponseEntity.ok(attendanceService.getAttendanceForSlotAndDate(slotId, date));
    }

    /**
     * GET /api/attendance/class/{classId}?date=2024-05-10
     * All attendance rows for a class on that day (every scheduled session with recorded attendance).
     */
    @GetMapping("/class/{classId}")
    public ResponseEntity<List<AttendanceRecordDto>> getClassAttendance(
            @PathVariable Long classId,
            @RequestParam("date") String dateString) {
        LocalDate date = LocalDate.parse(dateString);
        return ResponseEntity.ok(attendanceService.getClassAttendanceForDate(classId, date));
    }

    /**
     * GET /api/attendance/student/{studentId}/absences
     * All sessions where the student was marked absent.
     */
    @GetMapping("/student/{studentId}/absences")
    public ResponseEntity<List<AttendanceRecordDto>> getStudentAbsences(
            @PathVariable Long studentId) {
        return ResponseEntity.ok(attendanceService.getStudentAbsences(studentId));
    }
}
