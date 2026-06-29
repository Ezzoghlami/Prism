package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.*;

import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CourseResponseDto {
    private Long id;
    private String courseId;
    private String name;
    private String code;
    private String description;
    private String metadata;
    private Integer coefficient;
    private Integer semester;
    private Long departmentId;
    private String departmentName;
    private Long establishmentId;
    private String establishmentName;
    private List<CourseAssignmentDto> assignments;
}
