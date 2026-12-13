package com.example.project.sms.service;

import com.example.project.register.model.EventDistribution;
import com.example.project.register.model.Registration;
import com.example.project.register.repository.EventDistributionRepository;
import com.example.project.register.repository.RegistrationRepository;
import com.example.project.sms.dto.SmsBroadcastSummaryDTO;
import com.example.project.sms.dto.SmsPreviewResponse;
import com.example.project.sms.dto.SmsTestSendResponse;
import com.example.project.sms.model.SmsBroadcast;
import com.example.project.sms.repository.SmsBroadcastRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * APPROVED শিক্ষার্থীদের কাছে একটা কাস্টম SMS template (placeholder শোধিত)
 * একসাথে পাঠানোর entry point — আসল পাঠানোর কাজ SmsBroadcastWorker-এ
 * ব্যাকগ্রাউন্ডে হয়।
 */
@Service
public class SmsBroadcastService {

    @Autowired
    private RegistrationRepository registrationRepository;

    @Autowired
    private EventDistributionRepository eventDistributionRepository;

    @Autowired
    private SmsBroadcastRepository smsBroadcastRepository;

    @Autowired
    private SmsBroadcastWorker smsBroadcastWorker;

    @Autowired
    private SslWirelessClient sslWirelessClient;

    /** Broadcast করার আগে একজন নির্দিষ্ট নম্বরে টেস্ট SMS পাঠানো — ফোন রেজিস্ট্রেশনে মিললে placeholder-ও বসে। */
    public SmsTestSendResponse sendTest(String phone, String template) {
        if (phone == null || phone.trim().isEmpty()) {
            throw new RuntimeException("ফোন নম্বর আবশ্যক।");
        }
        if (template == null || template.trim().isEmpty()) {
            throw new RuntimeException("মেসেজ খালি রাখা যাবে না।");
        }

        String lookupPhone = toLocalFormat(phone.trim());
        Registration registration = registrationRepository.findByPhone(lookupPhone).orElse(null);
        EventDistribution distribution = registration != null
                ? eventDistributionRepository.findByRegistrationId(registration.getId()).orElse(null)
                : null;

        String rendered = SmsTemplateRenderer.render(template, registration, distribution);
        String msisdn = SmsTemplateRenderer.normalizePhone(phone.trim());
        String csmsId = "TEST" + System.currentTimeMillis();

        Map<String, SslWirelessClient.Result> results = sslWirelessClient.sendDynamicBatch(
                List.of(new SslWirelessClient.Recipient(msisdn, rendered, csmsId)));
        SslWirelessClient.Result result = results.get(csmsId);

        SmsTestSendResponse response = new SmsTestSendResponse();
        response.setMatchedName(registration != null ? registration.getName() : null);
        response.setRenderedMessage(rendered);
        response.setSuccess(result != null && result.success());
        if (result == null) {
            response.setErrorMessage("রেসপন্স পাওয়া যায়নি");
        } else if (!result.success()) {
            response.setErrorMessage(result.errorMessage());
        }
        return response;
    }

    /** SSL Wireless-এ পাঠানোর জন্য normalizePhone 880 ফরম্যাটে আনে; DB lookup-এর জন্য উল্টো — 01xxxxxxxxx ফরম্যাটে আনা। */
    private String toLocalFormat(String phone) {
        String digits = phone.replaceAll("[^0-9]", "");
        if (digits.startsWith("880")) {
            return "0" + digits.substring(3);
        }
        if (digits.startsWith("0")) {
            return digits;
        }
        return "0" + digits;
    }

    public SmsPreviewResponse preview(String template) {
        List<Registration> approved = registrationRepository.findByStatus("APPROVED");
        SmsPreviewResponse response = new SmsPreviewResponse();
        response.setRecipientCount(approved.size());
        if (approved.isEmpty()) {
            response.setSampleName(null);
            response.setRenderedMessage(SmsTemplateRenderer.render(template, null, null));
            return response;
        }
        Registration sample = approved.get(0);
        EventDistribution distribution = eventDistributionRepository
                .findByRegistrationId(sample.getId()).orElse(null);
        response.setSampleName(sample.getName());
        response.setRenderedMessage(SmsTemplateRenderer.render(template, sample, distribution));
        return response;
    }

    public SmsBroadcastSummaryDTO startBroadcast(String template) {
        if (template == null || template.trim().isEmpty()) {
            throw new RuntimeException("মেসেজ খালি রাখা যাবে না।");
        }
        List<Registration> approved = registrationRepository.findByStatus("APPROVED");
        if (approved.isEmpty()) {
            throw new RuntimeException("কোনো APPROVED রেজিস্ট্রেশন পাওয়া যায়নি।");
        }

        SmsBroadcast broadcast = new SmsBroadcast();
        broadcast.setMessage(template);
        broadcast.setTotalRecipients(approved.size());
        broadcast.setStatus("RUNNING");
        broadcast.setStartedAt(LocalDateTime.now());
        broadcast.setCreatedBy(currentUser());
        SmsBroadcast saved = smsBroadcastRepository.save(broadcast);

        smsBroadcastWorker.processBroadcastAsync(saved.getId(), template, approved);

        return toSummary(saved);
    }

    public SmsBroadcastSummaryDTO getBroadcast(Long id) {
        SmsBroadcast broadcast = smsBroadcastRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Broadcast পাওয়া যায়নি।"));
        return toSummary(broadcast);
    }

    public List<SmsBroadcastSummaryDTO> getAllBroadcasts() {
        return smsBroadcastRepository.findAllByOrderByStartedAtDesc().stream()
                .map(this::toSummary)
                .toList();
    }

    private SmsBroadcastSummaryDTO toSummary(SmsBroadcast broadcast) {
        SmsBroadcastSummaryDTO dto = new SmsBroadcastSummaryDTO();
        dto.setId(broadcast.getId());
        dto.setMessage(broadcast.getMessage());
        dto.setTotalRecipients(broadcast.getTotalRecipients());
        dto.setSentCount(broadcast.getSentCount());
        dto.setFailedCount(broadcast.getFailedCount());
        dto.setStatus(broadcast.getStatus());
        dto.setCreatedBy(broadcast.getCreatedBy());
        dto.setStartedAt(broadcast.getStartedAt());
        dto.setCompletedAt(broadcast.getCompletedAt());
        return dto;
    }

    private String currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal().toString())) {
            return auth.getName();
        }
        return "SYSTEM";
    }
}
