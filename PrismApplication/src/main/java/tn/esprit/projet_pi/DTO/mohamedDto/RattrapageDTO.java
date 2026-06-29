package tn.esprit.projet_pi.DTO.mohamedDto;

import lombok.Data;
import tn.esprit.projet_pi.Enums.mohamedEnums.SessionType;
import java.time.LocalDate;
import java.time.LocalTime;

@Data
public class RattrapageDTO {
    private Long classId;
    private Long courseId;
    private Long teacherId;
    private Long roomId;
    private LocalDate date;
    private LocalTime startTime;
    private LocalTime endTime;
    private SessionType sessionType;
    private String academicYear;
    private String semester;
}
