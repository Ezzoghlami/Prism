package tn.esprit.projet_pi.Services.hadilService.hadilimplementations;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.hadildto.*;

import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.hadilEntity.*;
import tn.esprit.projet_pi.Enums.hadilEnums.GradeStatus;
import tn.esprit.projet_pi.Enums.hadilEnums.ExamType;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;

import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.hadilRepository.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
@org.springframework.transaction.annotation.Transactional
public class ExamTypeService {

    private final ExamAttemptRepository examAttemptRepository;
    private final ExamsRepository examsRepository;
    private final GradeRepository gradeRepository;
    private final QcmQuestionRepository qcmQuestionRepository;
    private final QcmChoiceRepository qcmChoiceRepository;
    private final UserRepository userRepository;

    // ============ WRITTEN ============

    public ExamAttempt submitWrittenAnswer(Long attemptId, String answerText) {
        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new RuntimeException("Attempt not found"));

        if (attempt.getExam().getExamType() != ExamType.WRITTEN) {
            throw new RuntimeException("This exam is not a WRITTEN exam");
        }

        // Rule: cannot submit before half time
        long minutes = java.time.Duration.between(attempt.getStartTime(), LocalDateTime.now()).toMinutes();
        int totalDuration = attempt.getExam().getDuration();
        if (minutes < totalDuration / 2) {
            throw new RuntimeException("Cannot submit yet. You must wait at least half of the exam duration ("
                    + (totalDuration / 2) + " mins).");
        }

        attempt.setWrittenAnswer(answerText);
        attempt.setSubmissionStatus(true);
        attempt.setEndTime(LocalDateTime.now());
        attempt.setAttemptStatus(tn.esprit.projet_pi.Enums.hadilEnums.AttemptStatus.SUBMITTED);
        return examAttemptRepository.save(attempt);
    }

    public String getWrittenAnswer(Long attemptId) {
        return examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new RuntimeException("Attempt not found"))
                .getWrittenAnswer();
    }

    // ============ QCM ============

    public QcmQuestion createQuestion(Long examId, QcmQuestion question) {
        Exams exam = examsRepository.findById(examId)
                .orElseThrow(() -> new RuntimeException("Exam not found with id: " + examId));

        if (exam.getExamType() != ExamType.QCM) {
            throw new RuntimeException("This exam is not a QCM exam. Current type: " + exam.getExamType());
        }

        if (question.getQuestionText() == null || question.getQuestionText().trim().isEmpty()) {
            throw new RuntimeException("Question text cannot be empty.");
        }

        // Set the exam reference
        question.setExam(exam);

        // Set back-references for choices so they are saved with the question ID
        if (question.getChoices() != null) {
            question.getChoices().forEach(choice -> {
                if (choice.getChoiceText() == null || choice.getChoiceText().trim().isEmpty()) {
                    throw new RuntimeException("Choice text cannot be empty.");
                }
                choice.setQuestion(question);
            });
        }

        return qcmQuestionRepository.save(question);
    }

    public List<QcmQuestion> getQuestionsForTeacher(Long examId) {
        return qcmQuestionRepository.findByExamIdExam(examId);
    }

    public List<QcmQuestionDTO> getQuestionsForStudent(Long examId) {
        return qcmQuestionRepository.findByExamIdExam(examId).stream()
                .map(q -> QcmQuestionDTO.builder()
                        .id(q.getId())
                        .questionText(q.getQuestionText())
                        .points(q.getPoints())
                        .choices(q.getChoices().stream()
                                .map(c -> new QcmChoiceDTO(c.getId(), c.getChoiceText()))
                                .collect(Collectors.toList()))
                        .build())
                .collect(Collectors.toList());
    }

    public Grade submitQcmAndGrade(QcmSubmitDTO submitDTO) {
        ExamAttempt attempt = examAttemptRepository.findById(submitDTO.getAttemptId())
                .orElseThrow(() -> new RuntimeException("Attempt not found"));

        Exams exam = attempt.getExam();

        // Rule: cannot submit before half time
        long minutes = java.time.Duration.between(attempt.getStartTime(), LocalDateTime.now()).toMinutes();
        int totalDuration = exam.getDuration();
        if (minutes < totalDuration / 2) {
            throw new RuntimeException("Cannot submit yet. You must wait at least half of the exam duration ("
                    + (totalDuration / 2) + " mins).");
        }

        List<QcmQuestion> questions = qcmQuestionRepository.findByExamIdExam(exam.getIdExam());

        int totalPoints = questions.stream().mapToInt(QcmQuestion::getPoints).sum();
        
        // Calculer le score en direct sans sauvegarder d'entités StudentAnswer
        int earnedPoints = submitDTO.getAnswers().stream().mapToInt(ans -> {
            QcmChoice choice = qcmChoiceRepository.findById(ans.getChoiceId()).orElseThrow();
            QcmQuestion q = qcmQuestionRepository.findById(ans.getQuestionId()).orElseThrow();
            return choice.isCorrect() ? q.getPoints() : 0;
        }).sum();

        float score = totalPoints > 0 ? ((float) earnedPoints / totalPoints) * 20 : 0;
        
        System.out.println("DEBUG QCM Grade: Student=" + attempt.getStudent().getId() 
                + ", Earned=" + earnedPoints + ", Total=" + totalPoints + ", Result=" + score);

        Grade grade = Grade.builder()
                .exam(exam)
                .student(attempt.getStudent())
                .teacher(exam.getTeacher())
                .score(score)
                .gradedAt(LocalDateTime.now())
                .status(score >= 10 ? GradeStatus.PASSED : GradeStatus.FAILED)
                .build();

                attempt.setSubmissionStatus(true);
        attempt.setEndTime(LocalDateTime.now());
        attempt.setDurationUsed((int) minutes);
        attempt.setAttemptStatus(tn.esprit.projet_pi.Enums.hadilEnums.AttemptStatus.SUBMITTED);
        examAttemptRepository.save(attempt);

        return gradeRepository.save(grade);
    }

    public void deleteQuestion(Long questionId) {
        if (!qcmQuestionRepository.existsById(questionId)) {
            throw new RuntimeException("Question not found with id: " + questionId);
        }
        // Since orphanRemoval=true is now in the entity, choices will be deleted automatically
        qcmQuestionRepository.deleteById(questionId);
    }

    // ============ ORAL / PRACTICAL ============

    public byte[] generateAttendancePdf(Long examId) {
        Exams exam = examsRepository.findById(examId)
                .orElseThrow(() -> new RuntimeException("Exam not found"));

        List<User> students = userRepository.findByClassId(exam.getSchoolClassId())
                .stream()
                .filter(u -> u.getRole() == Role.ETUDIANT)
                .collect(Collectors.toList());

        return buildAttendancePdf(exam, students);
    }

    private byte[] buildAttendancePdf(Exams exam, List<User> students) {
        StringBuilder html = new StringBuilder();
        html.append("<html><body>");
        html.append("<h2>").append(exam.getExamType()).append(" — ").append(exam.getTitle()).append("</h2>");
        html.append("<table border='1' style='width:100%'>");
        html.append("<tr><th>#</th><th>Nom</th><th>Prénom</th><th>Présent</th><th>Note</th></tr>");

        int i = 1;
        for (User s : students) {
            html.append("<tr>")
                .append("<td>").append(i++).append("</td>")
                .append("<td>").append(s.getNom()).append("</td>")
                .append("<td>").append(s.getPrenom()).append("</td>")
                .append("<td>☐</td>")
                .append("<td>&nbsp;&nbsp;&nbsp;</td>")
                .append("</tr>");
        }

        html.append("</table></body></html>");
        return html.toString().getBytes();
    }
}

