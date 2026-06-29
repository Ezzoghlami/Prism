package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.Config.MaraneConfig.ApplicationUploadPaths;
import tn.esprit.projet_pi.Services.StoreServices.ProductImageStorageService;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

@Service
public class ProductImageStorageServiceImpl implements ProductImageStorageService {

    private final ApplicationUploadPaths uploadPaths;

    public ProductImageStorageServiceImpl(ApplicationUploadPaths uploadPaths) {
        this.uploadPaths = uploadPaths;
    }

    @Override
    public String storeProductImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File is required");
        }
        String original = file.getOriginalFilename();
        String suffix = (original != null && !original.isBlank()) ? original.replaceAll("[^a-zA-Z0-9._-]", "_") : "image";
        try {
            String safeName = UUID.randomUUID() + "_" + suffix;
            Path target = uploadPaths.getProductsDirectory().resolve(safeName);
            Files.write(target, file.getBytes());
            return "products/" + safeName;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store image");
        }
    }
}
