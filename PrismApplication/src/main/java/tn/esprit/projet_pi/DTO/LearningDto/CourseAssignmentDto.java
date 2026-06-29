package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CourseAssignmentDto {
    private Long sessionId;
    private Long teacherId;
    private String teacherName;
    private Long classId;
    private String className;
}
