package tn.esprit.projet_pi.Controllers.StoreControllers;

import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalBulkStatusRequest;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalBulkStatusResponse;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalProductAnalyzeResponse;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalProductImportResponse;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalProductResponse;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalProductStatsResponse;
import tn.esprit.projet_pi.Enums.StoreEnums.ImportStatus;
import tn.esprit.projet_pi.Services.StoreServices.ExternalProductService;

import java.util.List;

@RestController
@RequestMapping("/api/admin/external-products")
@CrossOrigin("*")
public class AdminExternalProductController {

    private final ExternalProductService externalProductService;

    public AdminExternalProductController(ExternalProductService externalProductService) {
        this.externalProductService = externalProductService;
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ExternalProductImportResponse importExternalProducts(
            @RequestPart("file") MultipartFile file,
            @RequestPart(name = "source", required = false) String source
    ) {
        return externalProductService.importFromFile(file, source);
    }

    @PostMapping("/analyze")
    public ExternalProductAnalyzeResponse analyzeExternalProducts() {
        return externalProductService.analyzePendingProducts();
    }

    @GetMapping
    public List<ExternalProductResponse> listForAdmin(
            @RequestParam(required = false) ImportStatus status
    ) {
        return externalProductService.listForAdmin(status);
    }

    @GetMapping("/search")
    public Page<ExternalProductResponse> search(
            @RequestParam(required = false) ImportStatus status,
            @RequestParam(required = false) String source,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Double minScore,
            @RequestParam(required = false) Double maxScore,
            @PageableDefault(size = 12) Pageable pageable
    ) {
        return externalProductService.searchForAdmin(status, source, q, minScore, maxScore, pageable);
    }

    @GetMapping("/stats")
    public ExternalProductStatsResponse stats() {
        return externalProductService.getStats();
    }

    @PutMapping("/bulk-status")
    public ExternalBulkStatusResponse bulkStatus(@Valid @RequestBody ExternalBulkStatusRequest request) {
        return externalProductService.bulkStatus(request.ids(), request.action());
    }

    @PutMapping("/{id}/approve")
    public ExternalProductResponse approve(@PathVariable Integer id) {
        return externalProductService.approve(id);
    }

    @PutMapping("/{id}/reject")
    public ExternalProductResponse reject(@PathVariable Integer id) {
        return externalProductService.reject(id);
    }

    @PutMapping("/{id}/publish")
    public ExternalProductResponse publish(
            @PathVariable Integer id,
            @RequestParam(name = "initialStock", required = false) Integer initialStock,
            @RequestParam(name = "imageUrl", required = false) String imageUrl
    ) {
        return externalProductService.publishApproved(id, initialStock, imageUrl);
    }
}
