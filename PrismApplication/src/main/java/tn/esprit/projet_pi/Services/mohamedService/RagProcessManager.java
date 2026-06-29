package tn.esprit.projet_pi.Services.mohamedService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import tn.esprit.projet_pi.Config.mohamedConfig.RagProperties;

import jakarta.annotation.PreDestroy;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class RagProcessManager implements ApplicationRunner {

    private final RagProperties ragProperties;
    private final RagService ragService;
    private Process process;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        if (!ragProperties.getStartup().isEnabled()) {
            log.info("RAG auto-start disabled. Using external RAG service at {}", ragProperties.getBaseUrl());
            return;
        }

        if (isHealthy()) {
            log.info("RAG service already available at {}", ragProperties.getBaseUrl());
            return;
        }

        try {
            startProcess();
            waitForHealth();
        } catch (IOException e) {
            handleRagStartupFailure(e);
        } catch (IllegalStateException e) {
            handleRagStartupFailure(e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            handleRagStartupFailure(e);
        }
    }

    private void handleRagStartupFailure(Exception cause) throws Exception {
        if (ragProperties.getStartup().isFailOnError()) {
            if (cause instanceof IOException io) {
                throw io;
            }
            if (cause instanceof IllegalStateException ise) {
                throw ise;
            }
            if (cause instanceof InterruptedException ie) {
                throw new IllegalStateException("Interrupted while waiting for RAG", ie);
            }
            throw new IllegalStateException(cause);
        }
        log.error(
                "RAG auto-start failed; Spring continues without embedded RAG. Cause: {}",
                cause.getMessage() != null ? cause.getMessage() : cause.toString()
        );
        log.error(
                "Repair the Python env under lms-rag-report, e.g. PowerShell: "
                        + "cd lms-rag-report; py -3 -m venv .venv314; .\\.venv314\\Scripts\\python.exe -m ensurepip --upgrade; "
                        + ".\\.venv314\\Scripts\\pip.exe install -r requirements.txt"
        );
    }

    /**
     * {@code user.dir} is often the backend module when running from IntelliJ, but can be a parent
     * folder in a monorepo — walk up until {@code lms-rag-report} (working-directory) exists.
     */
    private Path resolveProjectRootContainingRagFolder() {
        Path start = Paths.get("").toAbsolutePath().normalize();
        String wd = ragProperties.getStartup().getWorkingDirectory();
        if (wd == null || wd.isBlank()) {
            return start;
        }
        Path relativeWd = Paths.get(wd);
        Path candidate = start;
        for (int i = 0; i < 10; i++) {
            if (Files.isDirectory(candidate.resolve(relativeWd))) {
                return candidate;
            }
            Path parent = candidate.getParent();
            if (parent == null || parent.equals(candidate)) {
                break;
            }
            candidate = parent;
        }
        return start;
    }

    private Path resolvePythonExecutable(Path projectRoot, Path workingDirectory) {
        String configured = ragProperties.getStartup().getPythonExecutable();
        if (configured != null && !configured.isBlank()) {
            Path p = projectRoot.resolve(configured).normalize();
            if (Files.exists(p)) {
                return p;
            }
            log.warn("Configured RAG python not found at {}. Trying fallbacks under {}.", p, workingDirectory);
        }
        Path[] fallbacks = new Path[]{
                workingDirectory.resolve(".venv314/Scripts/python.exe"),
                workingDirectory.resolve("venv/Scripts/python.exe"),
                workingDirectory.resolve(".venv/Scripts/python.exe"),
        };
        for (Path fb : fallbacks) {
            if (Files.exists(fb)) {
                log.info("Using RAG Python interpreter: {}", fb);
                return fb;
            }
        }
        Path attempted = configured != null && !configured.isBlank()
                ? projectRoot.resolve(configured).normalize()
                : workingDirectory.resolve("venv/Scripts/python.exe");
        throw new IllegalStateException(
                "RAG python executable not found. Tried: "
                        + attempted
                        + " and .venv314/venv/.venv under "
                        + workingDirectory
                        + ". Set app.rag.startup.python-executable or create a venv in lms-rag-report."
        );
    }

    private void startProcess() throws IOException {
        Path projectRoot = resolveProjectRootContainingRagFolder();
        Path workingDirectory = projectRoot
                .resolve(ragProperties.getStartup().getWorkingDirectory())
                .normalize();

        if (!Files.isDirectory(workingDirectory)) {
            throw new IllegalStateException(
                    "RAG working directory not found: " + workingDirectory
                            + ". Set IntelliJ run Working directory to the backend module folder, or check app.rag.startup.working-directory."
            );
        }

        Path pythonExecutable = resolvePythonExecutable(projectRoot, workingDirectory);

        List<String> command = List.of(
                pythonExecutable.toString(),
                "-m",
                "uvicorn",
                "main:app",
                "--host",
                ragProperties.getStartup().getHost(),
                "--port",
                String.valueOf(ragProperties.getStartup().getPort())
        );

        log.info("Starting local RAG service from {}", workingDirectory);
        process = new ProcessBuilder(command)
                .directory(new File(workingDirectory.toString()))
                .redirectErrorStream(true)
                .inheritIO()
                .start();
    }

    private void waitForHealth() throws InterruptedException {
        Instant deadline = Instant.now().plusSeconds(ragProperties.getStartup().getHealthTimeoutSeconds());

        while (Instant.now().isBefore(deadline)) {
            if (process != null && !process.isAlive()) {
                int exit = process.exitValue();
                throw new IllegalStateException(
                        "RAG process exited with code "
                                + exit
                                + " before becoming healthy (check console above: often \"No module named uvicorn\" "
                                + "→ run pip install -r lms-rag-report/requirements.txt in that venv)."
                );
            }

            if (isHealthy()) {
                log.info("RAG service is healthy at {}", ragProperties.getBaseUrl());
                return;
            }

            Thread.sleep(2000);
        }

        throw new IllegalStateException(
                "RAG service did not become healthy within "
                        + ragProperties.getStartup().getHealthTimeoutSeconds()
                        + " seconds."
        );
    }

    private boolean isHealthy() {
        Map response = ragService.getHealth();
        if (Boolean.TRUE.equals(response.get("error"))) {
            log.debug("RAG health check failed: {}", response.get("message"));
        }
        return response != null
                && !Boolean.TRUE.equals(response.get("error"))
                && "ok".equalsIgnoreCase(String.valueOf(response.get("status")));
    }

    @PreDestroy
    public void shutdown() {
        if (process != null && process.isAlive()) {
            log.info("Stopping local RAG service process.");
            process.destroy();
        }
    }
}
