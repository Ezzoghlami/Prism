package tn.esprit.projet_pi.Services.StoreServices;

import org.springframework.web.multipart.MultipartFile;

public interface ProductImageStorageService {
    String storeProductImage(MultipartFile file);
}
