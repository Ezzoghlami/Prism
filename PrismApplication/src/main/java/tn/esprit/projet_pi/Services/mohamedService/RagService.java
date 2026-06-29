package tn.esprit.projet_pi.Services.mohamedService;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import tn.esprit.projet_pi.Config.mohamedConfig.RagWebClientConfig;
import tn.esprit.projet_pi.Config.mohamedConfig.RagProperties;
import tn.esprit.projet_pi.DTO.mohamedDto.RagAskRequest;

import java.util.HashMap;
import java.util.Map;

/**
 * Strategy A: Spring Boot façade — all RAG / reports / indexing are delegated to the
 * Python FastAPI service ({@code lms-rag-report}) via {@link WebClient}.
 */
@Service
@RequiredArgsConstructor
public class RagService {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE =
            new ParameterizedTypeReference<>() {};

    @Qualifier(RagWebClientConfig.RAG_WEB_CLIENT)
    private final WebClient ragWebClient;
    private final RagProperties ragProperties;

    /**
     * General RAG ask: body is forwarded as snake_case JSON to Python {@code POST /ask}.
     */
    public Map<String, Object> ask(RagAskRequest request) {
        return post("/ask", request.toPythonMap());
    }

    public Map<String, Object> askStudent(Long studentId, String question) {
        return post("/ask/student/" + studentId, Map.of("question", question));
    }

    public Map<String, Object> generateFullReport(Long establishmentId, String language) {
        return post("/report/full/" + establishmentId, Map.of("language", language));
    }

    public Map<String, Object> generateWeeklyReport(Long establishmentId, String language) {
        return post("/report/weekly/" + establishmentId, Map.of("language", language));
    }

    public Map<String, Object> generateMonthlyReport(Long establishmentId, String language) {
        return post("/report/monthly/" + establishmentId, Map.of("language", language));
    }

    public Map<String, Object> generateTimetableReport(Long establishmentId, String language) {
        return post("/report/timetable/" + establishmentId, Map.of("language", language));
    }

    public Map<String, Object> generateStudentReport(Long establishmentId, String language) {
        return post("/report/students/" + establishmentId, Map.of("language", language));
    }

    public Map<String, Object> generateRoomReport(Long establishmentId, String language) {
        return post("/report/rooms/" + establishmentId, Map.of("language", language));
    }

    public Map<String, Object> generateDepartmentReport(Long establishmentId, String departmentName, String language) {
        Map<String, Object> body = new HashMap<>();
        body.put("language", language);
        body.put("department_name", departmentName);
        return post("/report/department/" + establishmentId, body);
    }

    public Map<String, Object> generateTeacherReport(Long teacherId, String language) {
        return post("/report/teacher/" + teacherId, Map.of("language", language));
    }

    public Map<String, Object> reindex() {
        return post("/reindex", Map.of());
    }

    public Map<String, Object> getStats() {
        return get("/stats");
    }

    public Map<String, Object> getHealth() {
        return get(ragProperties.getHealthPath());
    }

    private Map<String, Object> post(String path, Map<String, ?> body) {
        try {
            return ragWebClient.post()
                    .uri(path)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(MAP_TYPE)
                    .block();
        } catch (WebClientResponseException e) {
            return errorResponse(
                    "RAG HTTP " + e.getStatusCode().value(),
                    truncate(e.getResponseBodyAsString(), 2000));
        } catch (Exception e) {
            return unavailable(e);
        }
    }

    private Map<String, Object> get(String path) {
        try {
            return ragWebClient.get()
                    .uri(path)
                    .retrieve()
                    .bodyToMono(MAP_TYPE)
                    .block();
        } catch (WebClientResponseException e) {
            return errorResponse(
                    "RAG HTTP " + e.getStatusCode().value(),
                    truncate(e.getResponseBodyAsString(), 2000));
        } catch (Exception e) {
            return unavailable(e);
        }
    }

    private Map<String, Object> errorResponse(String code, String detail) {
        Map<String, Object> m = new HashMap<>();
        m.put("error", true);
        m.put("message", code + (detail != null && !detail.isBlank() ? ": " + detail : ""));
        return m;
    }

    private Map<String, Object> unavailable(Exception e) {
        return Map.of(
                "error", true,
                "message",
                "RAG service unavailable at " + ragProperties.getBaseUrl()
                        + ". Start the Python FastAPI service or enable app.rag.startup.enabled. Root cause: "
                        + (e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName())
        );
    }

    private static String truncate(String s, int max) {
        if (s == null) {
            return "";
        }
        return s.length() <= max ? s : s.substring(0, max) + "…";
    }
}
