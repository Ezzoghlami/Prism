package tn.esprit.projet_pi.DTO.mohamedDto;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.Data;

/**
 * Body for {@code POST /api/ai/report/...} — matches Angular
 * {@code { language, department_name? }} and Python {@code ReportRequest}.
 */
@Data
public class RagReportRequest {

    private String language = "English";

    @JsonAlias("department_name")
    private String departmentName;
}
