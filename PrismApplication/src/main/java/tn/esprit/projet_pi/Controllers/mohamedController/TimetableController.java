package tn.esprit.projet_pi.Controllers.mohamedController;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.mohamedDto.RattrapageDTO;
import tn.esprit.projet_pi.DTO.mohamedDto.TimetableRiskReportDTO;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Enums.mohamedEnums.Semester;
import tn.esprit.projet_pi.Services.mohamedService.EmailService;
import tn.esprit.projet_pi.Services.mohamedService.TimetableService;
import tn.esprit.projet_pi.DTO.mohamedDto.TimetableGenerationResult;
import tn.esprit.projet_pi.DTO.mohamedDto.UpdateSlotDTO;
import java.util.List;
import java.util.Map;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/timetable")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class TimetableController {

    private final TimetableService service;
    private final EmailService emailService;
    @PostMapping("/generate")
    public ResponseEntity<TimetableGenerationResult> generate(
            @RequestParam Long establishmentId,
            @RequestParam(required = false) Long classId,
            @RequestParam(required = false) String level,
            @RequestParam Semester semester,
            @RequestParam String academicYear,
            @RequestParam String weekStart,
            @RequestParam(required = false) String notifyEmail,
            @RequestBody List<Long> courseIds) {

        if (classId == null && (level == null || level.isBlank())) {
            return ResponseEntity.badRequest().build();
        }

        LocalDate weekStartDate = LocalDate.parse(weekStart);
        TimetableGenerationResult result = service.generateTimetable(
                establishmentId, classId, level, semester, academicYear, courseIds, weekStartDate);

        if (notifyEmail != null && !notifyEmail.isEmpty()
                && result.getScheduledCourses() > 0) {
            emailService.sendTimetableNotification(
                    notifyEmail, "Admin", weekStart, result);
        }

        return ResponseEntity.ok(result);
    }
    
    @GetMapping("/class/{classId}")
    public ResponseEntity<List<TimetableSlot>> getByClass(@PathVariable Long classId) {
        return ResponseEntity.ok(service.getSlotsByClass(classId));
    }

    @GetMapping("/class/{classId}/teachers")
    public ResponseEntity<List<tn.esprit.projet_pi.Entities.MaraneEntities.User>> getTeachersByClass(@PathVariable Long classId) {
        return ResponseEntity.ok(service.getTeachersByClass(classId));
    }

    @GetMapping("/teacher/my")
    public ResponseEntity<List<TimetableSlot>> getMyTimetable(
            HttpServletRequest request) {
        Long teacherId = getAuthenticatedUserId(request);
        if (teacherId == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(service.getSlotsByTeacher(teacherId));
    }
    
    @GetMapping("/teacher/{teacherId}")
    public ResponseEntity<List<TimetableSlot>> getByTeacher(@PathVariable Long teacherId) {
        return ResponseEntity.ok(service.getSlotsByTeacher(teacherId));
    }
    
    /**
     * POST rattrapage — returns a minimal JSON body to avoid Hibernate/Jackson
     * serialization issues on the full {@link TimetableSlot} graph (common cause of HTTP 500).
     */
    @PostMapping("/rattrapage")
    public ResponseEntity<Map<String, Object>> addRattrapage(
            @RequestBody RattrapageDTO dto) {
        TimetableSlot slot = service.addRattrapage(dto);
        return ResponseEntity.ok(Map.of(
                "id", slot.getId(),
                "message", "Rattrapage créé avec succès"));
    }

    @PutMapping("/slot/{slotId}")
    public ResponseEntity<TimetableSlot> updateSlot(
            @PathVariable Long slotId,
            @RequestBody UpdateSlotDTO dto) {
        return ResponseEntity.ok(service.updateSlot(slotId, dto));
    }

    @DeleteMapping("/slot/{slotId}")
    public ResponseEntity<Void> deleteSlot(@PathVariable Long slotId) {
        service.deleteSlot(slotId);
        return ResponseEntity.noContent().build();
    }
    @PostMapping("/copy-week")
    public ResponseEntity<TimetableGenerationResult> copyWeek(
            @RequestParam Long establishmentId,
            @RequestParam String sourceWeekStart,
            @RequestParam String targetWeekStart,
            @RequestParam String academicYear,
            @RequestParam Semester semester) {

        LocalDate source = LocalDate.parse(sourceWeekStart);
        LocalDate target = LocalDate.parse(targetWeekStart);
        return ResponseEntity.ok(
                service.copyWeek(establishmentId, source, target,
                        academicYear, semester));
    }
    @GetMapping("/teacher/{teacherId}/classes")
    public ResponseEntity<List<Map<String, Object>>> getTeacherClasses(
            @PathVariable Long teacherId) {
        return ResponseEntity.ok(service.getTeacherClasses(teacherId));
    }

    @GetMapping("/teacher/{teacherId}/class/{classId}/courses")
    public ResponseEntity<List<Long>> getTeacherCoursesForClass(
            @PathVariable Long teacherId,
            @PathVariable Long classId) {
        return ResponseEntity.ok(
                service.getTeacherCoursesForClass(teacherId, classId));
    }
    @GetMapping("/class/{classId}/courses")
    public ResponseEntity<List<Long>> getCoursesByClass(
            @PathVariable Long classId) {
        return ResponseEntity.ok(service.getCoursesByClass(classId));
    }
    @GetMapping("/level/courses")
    public ResponseEntity<List<Long>> getCoursesByLevel(
            @RequestParam Long establishmentId,
            @RequestParam String level) {
        return ResponseEntity.ok(
                service.getCoursesByLevel(establishmentId, level));
    }

    @GetMapping("/level/slots")
    public ResponseEntity<List<TimetableSlot>> getSlotsByLevel(
            @RequestParam Long establishmentId,
            @RequestParam String level,
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) Semester semester,
            @RequestParam(required = false) String weekStart) {
        LocalDate weekStartDate = weekStart != null && !weekStart.isBlank()
                ? LocalDate.parse(weekStart)
                : null;
        return ResponseEntity.ok(
                service.getSlotsByLevel(
                        establishmentId, level, academicYear, semester, weekStartDate));
    }

    @GetMapping("/risk-report")
    public ResponseEntity<TimetableRiskReportDTO> getRiskReport(
            @RequestParam Long establishmentId,
            @RequestParam String weekStart) {
        LocalDate weekStartDate = LocalDate.parse(weekStart);
        return ResponseEntity.ok(
                service.getWeeklyRiskReport(establishmentId, weekStartDate));
    }
    // Add this method to TimetableController.java
    private Long getAuthenticatedUserId(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) return null;
        String token = authHeader.substring(7);
        Claims claims = Jwts.parserBuilder()
                .setSigningKey("monSuperSecretJWTKeyPourProjetPIEsprit2024XYZ!!".getBytes())
                .build()
                .parseClaimsJws(token)
                .getBody();
        return claims.get("id", Long.class);
    }
}
