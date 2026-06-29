package tn.esprit.projet_pi.Services.StoreServices;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalBulkStatusResponse;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalProductAnalyzeResponse;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalProductImportResponse;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalProductResponse;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalProductStatsResponse;
import tn.esprit.projet_pi.Enums.StoreEnums.ImportStatus;

import java.util.List;

public interface ExternalProductService {
    ExternalProductImportResponse importFromFile(MultipartFile file, String source);

    ExternalProductAnalyzeResponse analyzePendingProducts();

    List<ExternalProductResponse> listForAdmin(ImportStatus status);

    ExternalProductResponse approve(Integer id);

    ExternalProductResponse reject(Integer id);

    ExternalProductResponse publishApproved(Integer id, Integer initialStock, String imageUrl);

    List<ExternalProductResponse> listApprovedForPublic();

    Page<ExternalProductResponse> searchForAdmin(ImportStatus status, String source, String q, Double minScore, Double maxScore, Pageable pageable);

    ExternalProductStatsResponse getStats();

    ExternalBulkStatusResponse bulkStatus(List<Integer> ids, String action);
}
