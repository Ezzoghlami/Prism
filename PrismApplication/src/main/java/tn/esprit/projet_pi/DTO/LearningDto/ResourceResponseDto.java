package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import tn.esprit.projet_pi.Enums.LearningEnums.LearningResourceType;

@Getter
@Setter
@Builder
public class ResourceResponseDto {
    private Long id;
    private String fileName;
    private String fileUrl;
    private LearningResourceType type;
}
