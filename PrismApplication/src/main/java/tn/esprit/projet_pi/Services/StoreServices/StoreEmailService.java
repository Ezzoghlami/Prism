package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.Entities.StoreEntities.Commande;

public interface StoreEmailService {
    void sendOrderPaid(Commande order);
}
