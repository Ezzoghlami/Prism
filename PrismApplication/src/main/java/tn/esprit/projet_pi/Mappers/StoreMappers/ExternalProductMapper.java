package tn.esprit.projet_pi.Mappers.StoreMappers;

import org.springframework.stereotype.Component;
import tn.esprit.projet_pi.DTO.StoreDto.external.ExternalProductResponse;
import tn.esprit.projet_pi.Entities.StoreEntities.ExternalProduct;

@Component
public class ExternalProductMapper {
    public ExternalProductResponse toResponse(ExternalProduct p) {
        return new ExternalProductResponse(
                p.getId(),
                p.getExternalName(),
                p.getExternalCategory(),
                p.getExternalPrice(),
                p.getExternalImageUrl(),
                p.getSource(),
                p.getExternalRating(),
                p.getExternalSalesCount(),
                p.getAiScore(),
                p.getReason(),
                p.getStatus(),
                p.getCreatedAt(),
                p.getApprovedAt(),
                p.getPublishedAt(),
                p.getPublishedProductId()
        );
    }
}
