package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.DTO.StoreDto.payment.TwilioStatusResponse;
import tn.esprit.projet_pi.Entities.StoreEntities.Commande;

public interface SmsService {
    boolean sendOrderPaidSms(Commande order);
    TwilioStatusResponse getTwilioStatus();
}
