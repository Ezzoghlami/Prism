package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.Entities.StoreEntities.ExternalProduct;

import java.util.List;

public interface ExternalProductAiService {
    void analyze(List<ExternalProduct> products);
}
