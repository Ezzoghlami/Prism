package tn.esprit.projet_pi.Controllers.mohamedController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.esprit.projet_pi.DTO.mohamedDto.RagAskRequest;
import tn.esprit.projet_pi.DTO.mohamedDto.RagReportRequest;
import tn.esprit.projet_pi.DTO.mohamedDto.RagStudentQuestionBody;
import tn.esprit.projet_pi.Services.mohamedService.RagService;

import java.util.Map;

/**
 * Strategy A: façade REST sous {@code /api/ai} — tout est proxifié vers le microservice Python
 * (embeddings + Chroma + Groq) configuré via {@code app.rag.base-url}.
 */
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class RagController {

    private final RagService ragService;

    @PostMapping("/ask")
    public ResponseEntity<Map<String, Object>> ask(@Valid @RequestBody RagAskRequest body) {
        return ResponseEntity.ok(ragService.ask(body));
    }

    /**
     * Aligné sur Python {@code POST /ask/student/{student_id}}.
     */
    @PostMapping("/ask/student/{studentId}")
    public ResponseEntity<Map<String, Object>> askStudent(
            @PathVariable Long studentId,
            @Valid @RequestBody RagStudentQuestionBody body) {
        return ResponseEntity.ok(ragService.askStudent(studentId, body.getQuestion()));
    }

    @PostMapping("/report/full/{establishmentId}")
    public ResponseEntity<Map<String, Object>> reportFull(
            @PathVariable Long establishmentId,
            @RequestBody(required = false) RagReportRequest body) {
        return ResponseEntity.ok(ragService.generateFullReport(establishmentId, language(body)));
    }

    @PostMapping("/report/weekly/{establishmentId}")
    public ResponseEntity<Map<String, Object>> reportWeekly(
            @PathVariable Long establishmentId,
            @RequestBody(required = false) RagReportRequest body) {
        return ResponseEntity.ok(ragService.generateWeeklyReport(establishmentId, language(body)));
    }

    @PostMapping("/report/monthly/{establishmentId}")
    public ResponseEntity<Map<String, Object>> reportMonthly(
            @PathVariable Long establishmentId,
            @RequestBody(required = false) RagReportRequest body) {
        return ResponseEntity.ok(ragService.generateMonthlyReport(establishmentId, language(body)));
    }

    @PostMapping("/report/timetable/{establishmentId}")
    public ResponseEntity<Map<String, Object>> reportTimetable(
            @PathVariable Long establishmentId,
            @RequestBody(required = false) RagReportRequest body) {
        return ResponseEntity.ok(ragService.generateTimetableReport(establishmentId, language(body)));
    }

    @PostMapping("/report/students/{establishmentId}")
    public ResponseEntity<Map<String, Object>> reportStudents(
            @PathVariable Long establishmentId,
            @RequestBody(required = false) RagReportRequest body) {
        return ResponseEntity.ok(ragService.generateStudentReport(establishmentId, language(body)));
    }

    @PostMapping("/report/rooms/{establishmentId}")
    public ResponseEntity<Map<String, Object>> reportRooms(
            @PathVariable Long establishmentId,
            @RequestBody(required = false) RagReportRequest body) {
        return ResponseEntity.ok(ragService.generateRoomReport(establishmentId, language(body)));
    }

    @PostMapping("/report/department/{establishmentId}")
    public ResponseEntity<Map<String, Object>> reportDepartment(
            @PathVariable Long establishmentId,
            @RequestBody(required = false) RagReportRequest body) {
        if (body == null || body.getDepartmentName() == null || body.getDepartmentName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", true,
                    "message", "departmentName (or department_name) is required in JSON body."));
        }
        return ResponseEntity.ok(ragService.generateDepartmentReport(
                establishmentId, body.getDepartmentName(), language(body)));
    }

    @PostMapping("/report/teacher/{teacherId}")
    public ResponseEntity<Map<String, Object>> reportTeacher(
            @PathVariable Long teacherId,
            @RequestBody(required = false) RagReportRequest body) {
        return ResponseEntity.ok(ragService.generateTeacherReport(teacherId, language(body)));
    }

    private static String language(RagReportRequest body) {
        if (body == null || body.getLanguage() == null || body.getLanguage().isBlank()) {
            return "English";
        }
        return body.getLanguage();
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        return ResponseEntity.ok(ragService.getStats());
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(ragService.getHealth());
    }

    @PostMapping("/reindex")
    public ResponseEntity<Map<String, Object>> reindex() {
        return ResponseEntity.ok(ragService.reindex());
    }
}
