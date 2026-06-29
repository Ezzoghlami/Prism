package tn.esprit.projet_pi.DTO.mohamedDto;

import lombok.Data;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.mohamedEnums.DayOfWeek;
import tn.esprit.projet_pi.Enums.mohamedEnums.SessionCategory;
import tn.esprit.projet_pi.Enums.mohamedEnums.SessionType;
import java.time.LocalTime;

@Data
public class UpdateSlotDTO {
    private DayOfWeek dayOfWeek;
    private LocalTime startTime;
    private LocalTime endTime;
    private SessionType sessionType;
    private User teacher;
    private RoomRef room;
    private SessionCategory sessionCategory;
    @Data
    public static class RoomRef {
        private Long id;
    }
}
