package tn.esprit.projet_pi.Services.hadilService.hadilInterfaces;
import tn.esprit.projet_pi.DTO.hadildto.*;


import java.util.List;

public interface IExamAttemptServices {

    List<ExamAttemptDTO> retrieveAllAttempts();

    ExamAttemptDTO retrieveAttempt(Long idAttempt);

    ExamAttemptDTO startAttempt(Long studentId, Long examId);

    ExamAttemptDTO submitAttempt(Long attemptId);

    ExamAttemptDTO reportFraud(Long attemptId);

    ExamAttemptDTO reportTabSwitch(Long attemptId);

    ExamAttemptDTO requestRetryPermission(Long attemptId);

    ExamAttemptDTO approveRetry(Long attemptId, Long teacherId, boolean approved);

    List<ExamAttemptDTO> getStudentAttempts(Long studentId);
    List<ExamAttemptDTO> getExamAttempts(Long examId);

    List<tn.esprit.projet_pi.DTO.hadildto.FraudStudentDTO> getFraudulentAttemptsByTeacher(Long teacherId);
    List<tn.esprit.projet_pi.DTO.hadildto.FraudStudentDTO> getFraudulentAttemptsByTeacherAndClass(Long teacherId, Long schoolClassId);
    List<ExamAttemptDTO> getTeacherPendingRetriesByClass(Long teacherId, Long schoolClassId);
    void deleteAttempt(Long idAttempt);
    ExamAttemptDTO reopenAttempt(Long attemptId, Long teacherId);
}