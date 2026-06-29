package tn.esprit.projet_pi.Config;

import jakarta.annotation.PreDestroy;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.IOException;
import java.net.ServerSocket;

@Component
public class AIModelRunner implements CommandLineRunner {

    private Process aiProcess;

    @Override
    public void run(String... args) {
        // Run in a separate thread to avoid blocking Spring Boot startup
        new Thread(() -> {
            if (isPortInUse(8055)) {
                System.out.println("AI Service port 8055 is already in use. Assuming it's already running.");
                return;
            }

            System.out.println(" Starting AI Service (Python/FastAPI)...");
            try {
                // Determine path to ai-service (handle both dev and possible prod paths)
                File aiDir = new File("ai-service");
                if (!aiDir.exists()) {
                    // Try parent or alternative paths if needed, but in this structure it's in the root
                    System.err.println("Could not find ai-service directory at: " + aiDir.getAbsolutePath());
                    return;
                }

                ProcessBuilder pb = new ProcessBuilder("C:\\Users\\Marane Khedher\\AppData\\Local\\Programs\\Python\\Python310\\python.exe", "main.py");
                pb.directory(aiDir);
                pb.inheritIO(); // Pipe Python output to Spring Boot console
                
                aiProcess = pb.start();
                System.out.println(" AI Service process started successfully.");
                
                // Keep track of the process
                aiProcess.waitFor();
                System.out.println("AI Service process terminated.");
                
            } catch (IOException | InterruptedException e) {
                System.err.println(" Failed to launch AI Service: " + e.getMessage());
            }
        }).start();
    }

    private boolean isPortInUse(int port) {
        try (ServerSocket ignored = new ServerSocket(port)) {
            return false;
        } catch (IOException e) {
            return true;
        }
    }

    @PreDestroy
    public void stopAI() {
        if (aiProcess != null && aiProcess.isAlive()) {
            System.out.println(" Shutting down AI Service...");
            aiProcess.destroy();
            // Optional: aiProcess.destroyForcibly() if it doesn't stop
        }
    }
}
