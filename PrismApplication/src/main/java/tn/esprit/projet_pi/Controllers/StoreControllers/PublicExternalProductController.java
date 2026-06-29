package tn.esprit.projet_pi.Controllers.StoreControllers;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalProductResponse;
import tn.esprit.projet_pi.Services.StoreServices.ExternalProductService;

import java.util.List;

@RestController
@RequestMapping("/api/public/external-products")
@CrossOrigin("*")
public class PublicExternalProductController {

    private final ExternalProductService externalProductService;

    public PublicExternalProductController(ExternalProductService externalProductService) {
        this.externalProductService = externalProductService;
    }

    @GetMapping("/approved")
    public List<ExternalProductResponse> listApproved() {
        return externalProductService.listApprovedForPublic();
    }
}
