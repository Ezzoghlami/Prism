package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class TpRequestDto {
    private String title;
    private String instructions;
    private LocalDateTime deadline;
}
