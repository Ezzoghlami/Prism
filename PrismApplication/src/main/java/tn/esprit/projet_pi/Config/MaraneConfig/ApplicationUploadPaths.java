package tn.esprit.projet_pi.Config.MaraneConfig;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * Répertoire local unique pour tous les fichiers uploadés (images produits, factures, etc.).
 * Le chemin configuré ({@code app.upload.dir}) est résolu en <strong>absolu</strong> au démarrage
 * pour éviter les incohérences selon le répertoire de travail du processus.
 * <p>
 * Les URLs HTTP exposées restent {@code /uploads/...} via {@link WebMvcConfig} (fichiers sous ce dossier).
 */
@Component
public class ApplicationUploadPaths {

    private static final Logger log = LoggerFactory.getLogger(ApplicationUploadPaths.class);

    private final Path root;
    private final Path productsDirectory;
    private final Path invoicesDirectory;
    private final Path invoiceAssetsDirectory;
    private final Path learningDirectory;

    public ApplicationUploadPaths(@Value("${app.upload.dir:uploads}") String configuredDir) {
        this.root = Paths.get(configuredDir).toAbsolutePath().normalize();
        this.productsDirectory = root.resolve("products");
        this.invoicesDirectory = root.resolve("invoices");
        this.invoiceAssetsDirectory = root.resolve("invoice-assets");
        this.learningDirectory = root.resolve("learning");
        try {
            Files.createDirectories(productsDirectory);
            Files.createDirectories(invoicesDirectory);
            Files.createDirectories(invoiceAssetsDirectory);
            Files.createDirectories(learningDirectory);
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible de créer les dossiers d'upload sous " + root, e);
        }
        log.info("Stockage fichiers local — racine: {}", this.root);
        log.info("  → produits: {}", this.productsDirectory);
        log.info("  → factures: {}", this.invoicesDirectory);
        log.info("  → assets facture: {}", this.invoiceAssetsDirectory);
    }

    public Path getRoot() {
        return root;
    }

    /** Sous-dossier {@code products/} — ce qui est stocké en base est typiquement {@code products/nomFichier}. */
    public Path getProductsDirectory() {
        return productsDirectory;
    }

    public Path getInvoicesDirectory() {
        return invoicesDirectory;
    }

    public Path getInvoiceAssetsDirectory() {
        return invoiceAssetsDirectory;
    }

    public Path getLearningDirectory() {
        return learningDirectory;
    }

    /**
     * Préfixe pour {@link org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry} (doit finir par /).
     */
    public String getPublicResourceUriPrefix() {
        String uri = root.toUri().toString();
        return uri.endsWith("/") ? uri : uri + "/";
    }
}
