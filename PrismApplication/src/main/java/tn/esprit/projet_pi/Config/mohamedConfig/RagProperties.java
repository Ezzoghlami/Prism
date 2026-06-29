package tn.esprit.projet_pi.Config.mohamedConfig;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "app.rag")
public class RagProperties {

    private String baseUrl = "http://127.0.0.1:8000";
    private String healthPath = "/health";
    /** TCP connect timeout (ms) for calls to the Python RAG service. */
    private int connectTimeoutMs = 5_000;
    /** Response timeout (ms); reports can be slow — default 3 minutes. */
    private int readTimeoutMs = 180_000;
    private final Startup startup = new Startup();

    @Getter
    @Setter
    public static class Startup {
        private boolean enabled = false;
        /** Relative to backend root; RagProcessManager falls back to venv/.venv if missing. */
        private String pythonExecutable = "lms-rag-report/.venv314/Scripts/python.exe";
        private String workingDirectory = "lms-rag-report";
        private String host = "127.0.0.1";
        private int port = 8000;
        private int healthTimeoutSeconds = 45;
        /**
         * If false, a failed RAG subprocess (missing uvicorn, bad venv, etc.) logs an error and Spring Boot still starts.
         * Set true in CI when the app must not start without RAG.
         */
        private boolean failOnError = false;
    }
}
