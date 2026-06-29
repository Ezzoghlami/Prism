package tn.esprit.projet_pi.Services.AdemServices.Implementations;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class CandidatureFileStorageService {

    @Value("${app.upload.dir:uploads/candidatures}")
    private String configuredUploadDir;

    private Path uploadPath;

    @PostConstruct
    void init() throws IOException {
        uploadPath = Paths.get(configuredUploadDir).toAbsolutePath().normalize();
        Files.createDirectories(uploadPath);
    }

    /** Préfixe Spring ResourceHandler ({@code file:/.../}) */
    public String getResourceLocationUri() {
        String uri = uploadPath.toUri().toString();
        return uri.endsWith("/") ? uri : uri + "/";
    }

    /**
     * Enregistre le fichier et retourne le nom stocké (UUID + extension).
     */
    public String store(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Fichier vide");
        }
        String original = file.getOriginalFilename();
        String ext = validateAndGetExtension(original, file.getContentType());
        String storedName = UUID.randomUUID() + ext;
        Path target = uploadPath.resolve(storedName);
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        }
        return storedName;
    }

    private static final Set<String> ALLOWED_EXT = Set.of(".pdf", ".doc", ".docx");

    private String validateAndGetExtension(String originalFilename, String contentType) {
        if (originalFilename == null || !originalFilename.contains(".")) {
            throw new IllegalArgumentException("Extension requise");
        }
        String ext = originalFilename.substring(originalFilename.lastIndexOf('.')).toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXT.contains(ext)) {
            throw new IllegalArgumentException("Extension non autorisée");
        }
        if (contentType != null && !contentType.isBlank()) {
            String ct = contentType.toLowerCase(Locale.ROOT);
            if (ct.contains("octet-stream")) {
                return ext;
            }
            boolean ok = ct.contains("pdf")
                    || ct.contains("msword")
                    || ct.contains("wordprocessingml")
                    || ct.contains("officedocument");
            if (!ok) {
                throw new IllegalArgumentException("Type de fichier non autorisé");
            }
        }
        return ext;
    }
}
