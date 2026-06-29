package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.*;

import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TeacherCourseClassResponseDto {
    private Long id;
    private Long teacherId;
    private String teacherName;
    private String teacherEmail;
    private String teacherPhoto;
    private String teacherPhone;
    private List<String> teacherSubjects;
    private List<Long> teacherSubjectIds;
    private Long courseId;
    private String courseName;
    private String courseCode;
    private Long classId;
    private String className;
}
