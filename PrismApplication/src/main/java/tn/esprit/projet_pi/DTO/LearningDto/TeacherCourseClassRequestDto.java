package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TeacherCourseClassRequestDto {
    private Long teacherId;
    private Long courseId;
    private Long classId;
}
