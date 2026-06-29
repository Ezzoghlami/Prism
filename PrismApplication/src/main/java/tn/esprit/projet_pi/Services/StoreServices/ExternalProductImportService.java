package tn.esprit.projet_pi.Services.StoreServices;

import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ExternalProductImportService {
    List<ExternalProductSeed> parse(MultipartFile file, String fallbackSource);

    record ExternalProductSeed(
            String externalName,
            String externalCategory,
            double externalPrice,
            String externalImageUrl,
            String source,
            Double externalRating,
            Integer externalSalesCount
    ) {
    }
}
