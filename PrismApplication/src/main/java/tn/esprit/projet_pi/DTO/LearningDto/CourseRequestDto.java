package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CourseRequestDto {
    private String courseId;
    private String name;
    private String code;
    private String description;
    private String metadata;
    private Integer coefficient;
    private Integer semester;
    private Long departmentId;
    private Long establishmentId;
}
