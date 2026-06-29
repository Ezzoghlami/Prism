package tn.esprit.projet_pi.DTO.mohamedDto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class TimetableRiskReportDTO {
    private String weekStart;
    private String weekEnd;
    private int totalSlots;
    private int totalTeachers;
    private int totalClasses;
    private List<RiskItem> risks = new ArrayList<>();

    @Data
    public static class RiskItem {
        private String severity;
        private String category;
        private String title;
        private String detail;
        private String recommendation;
    }
}
