package com.example.project.sms.service;

import com.example.project.register.model.EventDistribution;
import com.example.project.register.model.Registration;
import com.example.project.register.repository.EventDistributionRepository;
import com.example.project.sms.model.SmsBroadcast;
import com.example.project.sms.model.SmsLog;
import com.example.project.sms.repository.SmsBroadcastRepository;
import com.example.project.sms.repository.SmsLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * আসল SMS পাঠানোর ভারি কাজটা ব্যাকগ্রাউন্ডে (@Async) করে — আলাদা bean-এ
 * রাখা হয়েছে, কারণ একই ক্লাসের ভেতর থেকে @Async মেথড ডাকলে Spring-এর proxy
 * এড়িয়ে যায় (self-invocation), তখন আর async হয় না।
 */
@Service
public class SmsBroadcastWorker {

    private static final int BATCH_DELAY_MS = 500;

    @Autowired
    private EventDistributionRepository eventDistributionRepository;

    @Autowired
    private SmsBroadcastRepository smsBroadcastRepository;

    @Autowired
    private SmsLogRepository smsLogRepository;

    @Autowired
    private SslWirelessClient sslWirelessClient;

    @Async
    public void processBroadcastAsync(Long broadcastId, String template, List<Registration> recipients) {
        Map<Long, EventDistribution> distributionByRegistration = eventDistributionRepository
                .findByRegistrationIdIn(recipients.stream().map(Registration::getId).toList())
                .stream()
                .collect(Collectors.toMap(EventDistribution::getRegistrationId, d -> d));

        int sent = 0;
        int failed = 0;

        for (int start = 0; start < recipients.size(); start += SslWirelessClient.MAX_BATCH_SIZE) {
            int end = Math.min(start + SslWirelessClient.MAX_BATCH_SIZE, recipients.size());
            List<Registration> batch = recipients.subList(start, end);

            Map<String, Registration> registrationByCsmsId = new HashMap<>();
            Map<String, String> renderedByCsmsId = new HashMap<>();
            List<SslWirelessClient.Recipient> batchPayload = new ArrayList<>();

            for (Registration r : batch) {
                EventDistribution distribution = distributionByRegistration.get(r.getId());
                String rendered = SmsTemplateRenderer.render(template, r, distribution);
                String msisdn = SmsTemplateRenderer.normalizePhone(r.getPhone());
                String csmsId = "B" + broadcastId + "R" + r.getId();
                registrationByCsmsId.put(csmsId, r);
                renderedByCsmsId.put(csmsId, rendered);
                batchPayload.add(new SslWirelessClient.Recipient(msisdn, rendered, csmsId));
            }

            Map<String, SslWirelessClient.Result> results = sslWirelessClient.sendDynamicBatch(batchPayload);

            for (Map.Entry<String, Registration> entry : registrationByCsmsId.entrySet()) {
                String csmsId = entry.getKey();
                Registration r = entry.getValue();
                SslWirelessClient.Result result = results.get(csmsId);

                SmsLog log = new SmsLog();
                log.setBroadcastId(broadcastId);
                log.setRegistrationId(r.getId());
                log.setPhone(r.getPhone());
                log.setRenderedMessage(renderedByCsmsId.get(csmsId));
                log.setCsmsId(csmsId);
                if (result != null && result.success()) {
                    log.setStatus("SUCCESS");
                    sent++;
                } else {
                    log.setStatus("FAILED");
                    log.setErrorMessage(result != null ? result.errorMessage() : "রেসপন্স পাওয়া যায়নি");
                    failed++;
                }
                smsLogRepository.save(log);
            }

            updateProgress(broadcastId, sent, failed, end >= recipients.size());

            if (end < recipients.size()) {
                sleepQuietly();
            }
        }
    }

    private void updateProgress(Long broadcastId, int sent, int failed, boolean finished) {
        SmsBroadcast broadcast = smsBroadcastRepository.findById(broadcastId).orElse(null);
        if (broadcast == null) {
            return;
        }
        broadcast.setSentCount(sent);
        broadcast.setFailedCount(failed);
        if (finished) {
            broadcast.setStatus("COMPLETED");
            broadcast.setCompletedAt(LocalDateTime.now());
        }
        smsBroadcastRepository.save(broadcast);
    }

    private void sleepQuietly() {
        try {
            Thread.sleep(BATCH_DELAY_MS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
