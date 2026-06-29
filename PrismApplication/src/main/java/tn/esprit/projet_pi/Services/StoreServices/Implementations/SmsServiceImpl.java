package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import com.twilio.Twilio;
import com.twilio.exception.ApiException;
import com.twilio.rest.api.v2010.account.Message;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import tn.esprit.projet_pi.DTO.StoreDto.payment.TwilioStatusResponse;
import tn.esprit.projet_pi.Entities.StoreEntities.Commande;
import tn.esprit.projet_pi.Services.StoreServices.SmsService;

@Service
public class SmsServiceImpl implements SmsService {

    private static final Logger log = LoggerFactory.getLogger(SmsServiceImpl.class);

    @Value("${twilio.enabled:false}")
    private boolean enabled;
    @Value("${twilio.account-sid:}")
    private String accountSid;
    @Value("${twilio.auth-token:}")
    private String authToken;
    @Value("${twilio.from-number:}")
    private String fromNumber;
    @Value("${twilio.phone-default-prefix:+216}")
    private String phoneDefaultPrefix;

    @Override
    public TwilioStatusResponse getTwilioStatus() {
        if (!enabled) {
            return new TwilioStatusResponse(false, "Twilio SMS is disabled.");
        }
        if (!credentialsComplete()) {
            return new TwilioStatusResponse(false, "Twilio is not fully configured: provide SID/token/from-number.");
        }
        return new TwilioStatusResponse(true, "Order confirmation SMS is enabled.");
    }

    private boolean credentialsComplete() {
        return StringUtils.hasText(accountSid)
                && StringUtils.hasText(authToken)
                && StringUtils.hasText(fromNumber);
    }

    @Override
    public boolean sendOrderPaidSms(Commande order) {
        if (!enabled || !credentialsComplete()) {
            return false;
        }
        String to = normalizeToE164(order.getTel());
        if (!StringUtils.hasText(to)) {
            return false;
        }
        try {
            Twilio.init(accountSid, authToken);
            String msg = "PRISM — Order #" + order.getId() + " confirmed. Thank you for your purchase.";
            Message.creator(
                    new com.twilio.type.PhoneNumber(to),
                    new com.twilio.type.PhoneNumber(fromNumber.trim()),
                    msg
            ).create();
            return true;
        } catch (ApiException e) {
            log.warn("Twilio API error for order {}: {}", order.getId(), e.getMessage());
            return false;
        } catch (Exception e) {
            log.warn("SMS send failed for order {}", order.getId(), e);
            return false;
        }
    }

    private String normalizeToE164(String raw) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }
        String s = raw.trim().replaceAll("[\\s.-]", "");
        if (s.startsWith("+")) {
            String digits = s.substring(1).replaceAll("\\D", "");
            return digits.isEmpty() ? null : "+" + digits;
        }
        String digits = s.replaceAll("\\D", "");
        if (digits.isEmpty()) {
            return null;
        }
        if (digits.length() == 9 && digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        String prefix = phoneDefaultPrefix != null ? phoneDefaultPrefix.trim() : "+216";
        if (!prefix.startsWith("+")) {
            prefix = "+" + prefix;
        }
        String cc = prefix.substring(1);
        if (digits.startsWith(cc)) {
            return "+" + digits;
        }
        return prefix + digits;
    }
}
