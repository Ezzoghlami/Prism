package tn.esprit.projet_pi.Controllers.hadilController;

import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.hadildto.*;
import tn.esprit.projet_pi.Services.hadilService.hadilInterfaces.IExamAttemptServices;


import java.util.List;

@RestController
@RequestMapping("/exam-attempt")
@AllArgsConstructor
public class ExamAttemptController {

    private final IExamAttemptServices examAttemptServices;

    @GetMapping("/retrieveall")
    public List<ExamAttemptDTO> retrieveAllAttempts() {
        return examAttemptServices.retrieveAllAttempts();
    }

    @GetMapping("/retrieve/{idAttempt}")
    public ExamAttemptDTO retrieveAttempt(@PathVariable Long idAttempt) {
        return examAttemptServices.retrieveAttempt(idAttempt);
    }

    @PostMapping("/start/{studentId}/{examId}")
    public ExamAttemptDTO startAttempt(
            @PathVariable Long studentId,
            @PathVariable Long examId) {
        return examAttemptServices.startAttempt(studentId, examId);
    }

    @PutMapping("/submit/{attemptId}")
    public ExamAttemptDTO submitAttempt(@PathVariable Long attemptId) {
        return examAttemptServices.submitAttempt(attemptId);
    }

    @PutMapping("/fraud/{attemptId}")
    public ExamAttemptDTO reportFraud(@PathVariable Long attemptId) {
        return examAttemptServices.reportFraud(attemptId);
    }

    @PutMapping("/tab-switch/{attemptId}")
    public ExamAttemptDTO reportTabSwitch(@PathVariable Long attemptId) {
        return examAttemptServices.reportTabSwitch(attemptId);
    }

    @PutMapping("/retry-request/{attemptId}")
    public ExamAttemptDTO requestRetryPermission(@PathVariable Long attemptId) {
        return examAttemptServices.requestRetryPermission(attemptId);
    }

    @PutMapping("/retry-approve/{attemptId}/{teacherId}")
    public ExamAttemptDTO approveRetry(
            @PathVariable Long attemptId,
            @PathVariable Long teacherId,
            @RequestParam boolean approved) {
        return examAttemptServices.approveRetry(attemptId, teacherId, approved);
    }
    @GetMapping("/student/{studentId}")
    public List<ExamAttemptDTO> getStudentAttempts(@PathVariable Long studentId) {
        return examAttemptServices.getStudentAttempts(studentId);
    }

    @GetMapping("/exam/{examId}")
    public List<ExamAttemptDTO> getExamAttempts(@PathVariable Long examId) {
        return examAttemptServices.getExamAttempts(examId);
    }

    @GetMapping("/frauds/teacher/{teacherId}")
    public List<tn.esprit.projet_pi.DTO.hadildto.FraudStudentDTO> getFraudulentAttemptsByTeacher(@PathVariable Long teacherId) {
        return examAttemptServices.getFraudulentAttemptsByTeacher(teacherId);
    }

    @GetMapping("/frauds/teacher/{teacherId}/class/{schoolClassId}")
    public List<tn.esprit.projet_pi.DTO.hadildto.FraudStudentDTO> getFraudulentAttemptsByTeacherAndClass(
            @PathVariable Long teacherId,
            @PathVariable Long schoolClassId) {
        return examAttemptServices.getFraudulentAttemptsByTeacherAndClass(teacherId, schoolClassId);
    }

    @GetMapping("/retries/teacher/{teacherId}/class/{schoolClassId}")
    public List<ExamAttemptDTO> getTeacherPendingRetriesByClass(
            @PathVariable Long teacherId,
            @PathVariable Long schoolClassId) {
        return examAttemptServices.getTeacherPendingRetriesByClass(teacherId, schoolClassId);
    }

    @DeleteMapping("/delete/{idAttempt}")
    public void deleteAttempt(@PathVariable Long idAttempt) {
        examAttemptServices.deleteAttempt(idAttempt);
    }

    @PutMapping("/reopen/{attemptId}/{teacherId}")
    public ExamAttemptDTO reopenAttempt(
            @PathVariable Long attemptId,
            @PathVariable Long teacherId) {
        return examAttemptServices.reopenAttempt(attemptId, teacherId);
    }
}