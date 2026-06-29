package tn.esprit.projet_pi.Controllers.hadilController;

import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import tn.esprit.projet_pi.DTO.hadildto.*;
import tn.esprit.projet_pi.Entities.hadilEntity.*;
import tn.esprit.projet_pi.Services.hadilService.hadilimplementations.ExamTypeService;

import java.util.List;

@RestController
@RequestMapping("/exam-type")
@AllArgsConstructor
public class ExamTypeController {

    private final ExamTypeService examTypeService;

    // ============ WRITTEN ============
    @PostMapping("/written/submit/{attemptId}")
    public ExamAttempt submitWrittenAnswer(
            @PathVariable Long attemptId,
            @RequestBody String answerText) {
        return examTypeService.submitWrittenAnswer(attemptId, answerText);
    }

    @GetMapping("/written/answer/{attemptId}")
    public ResponseEntity<String> getWrittenAnswer(@PathVariable Long attemptId) {
        return ResponseEntity.ok(examTypeService.getWrittenAnswer(attemptId));
    }

    // ============ ORAL / PRACTICAL ============
    @GetMapping("/attendance-pdf/{examId}")
    public ResponseEntity<byte[]> getAttendancePdf(@PathVariable Long examId) {
        byte[] pdf = examTypeService.generateAttendancePdf(examId);
        return ResponseEntity.ok()
                .header("Content-Type", "text/html")
                .header("Content-Disposition", "attachment; filename=attendance.html")
                .body(pdf);
    }

    // ============ QCM ============
    @PostMapping("/qcm/question/{examId}")
    public QcmQuestion createQuestion(
            @PathVariable Long examId,
            @RequestBody QcmQuestion question) {
        try {
            return examTypeService.createQuestion(examId, question);
        } catch (Exception e) {
            e.printStackTrace(); // This will print the exact error in your IDE console
            throw e;
        }
    }

    @GetMapping("/qcm/questions/teacher/{examId}")
    public List<QcmQuestion> getQuestionsForTeacher(@PathVariable Long examId) {
        return examTypeService.getQuestionsForTeacher(examId);
    }

    @GetMapping("/qcm/questions/student/{examId}")
    public List<QcmQuestionDTO> getQuestionsForStudent(@PathVariable Long examId) {
        return examTypeService.getQuestionsForStudent(examId);
    }

    @PostMapping("/qcm/submit")
    public Grade submitQcm(@RequestBody QcmSubmitDTO submitDTO) {
        return examTypeService.submitQcmAndGrade(submitDTO);
    }

    @DeleteMapping("/qcm/question/{questionId}")
    public void deleteQuestion(@PathVariable Long questionId) {
        examTypeService.deleteQuestion(questionId);
    }
}
