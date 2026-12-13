package com.example.project.sms.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpEntity;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * SSL Wireless ISMS Plus — "dynamic" SMS API (প্রতিটা recipient আলাদা টেক্সট
 * পায়, একই request-এ)। একবারে সর্বোচ্চ ১০০ জন (তাদের limit) — ব্যাচে ভাগ করে
 * কল করতে হয়, এই ক্লাস একটা ব্যাচ (<=১০০) নিয়ে একবার কল করে।
 * ডকুমেন্টেশন: https://ismsplus.sslwireless.com/api-documentation
 */
@Component
public class SslWirelessClient {

    public static final int MAX_BATCH_SIZE = 100;

    @Value("${sms.ssl-wireless.base-url:https://smsplus.sslwireless.com/api/v3}")
    private String baseUrl;

    @Value("${sms.ssl-wireless.api-token:}")
    private String apiToken;

    @Value("${sms.ssl-wireless.sid:}")
    private String sid;

    /** BTRC non-masking নিয়ম: প্রতিটা SMS body অবশ্যই "{company} " দিয়ে শুরু হতে হবে, নাহলে "Invalid Nonmasking SMS format" আসে। */
    @Value("${sms.ssl-wireless.company-name:abnayemuminpur}")
    private String companyName;

    private final RestTemplate restTemplate = new RestTemplate();

    public record Recipient(String msisdn, String text, String csmsId) {
    }

    /** csmsId দিয়ে key করা — প্রতিটা recipient-এর ফলাফল (SUCCESS হলে null error)। */
    public record Result(String csmsId, boolean success, String errorMessage) {
    }

    public Map<String, Result> sendDynamicBatch(List<Recipient> batch) {
        if (batch.size() > MAX_BATCH_SIZE) {
            throw new IllegalArgumentException("একবারে সর্বোচ্চ " + MAX_BATCH_SIZE + " জন পাঠানো যায়।");
        }
        if (apiToken == null || apiToken.isBlank() || sid == null || sid.isBlank()) {
            throw new IllegalStateException("SSL Wireless API token/SID কনফিগার করা হয়নি (sms.ssl-wireless.api-token / sid)।");
        }

        List<Map<String, String>> smsArray = batch.stream()
                .map(r -> {
                    Map<String, String> item = new LinkedHashMap<>();
                    item.put("msisdn", r.msisdn());
                    item.put("text", withCompanyTag(r.text()));
                    item.put("csms_id", r.csmsId());
                    return item;
                })
                .toList();

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("api_token", apiToken);
        body.put("sid", sid);
        body.put("sms", smsArray);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

        Map<String, Result> results = new LinkedHashMap<>();
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restTemplate.postForObject(
                    baseUrl + "/send-sms/dynamic", request, Map.class);

            if (response == null) {
                for (Recipient r : batch) {
                    results.put(r.csmsId(), new Result(r.csmsId(), false, "খালি রেসপন্স"));
                }
                return results;
            }

            Object smsInfoObj = response.get("smsinfo");
            if (smsInfoObj instanceof List<?> smsInfo) {
                for (Object itemObj : smsInfo) {
                    if (itemObj instanceof Map<?, ?> item) {
                        String csmsId = String.valueOf(item.get("csms_id"));
                        String smsStatus = String.valueOf(item.get("sms_status"));
                        String statusMessage = String.valueOf(item.get("status_message"));
                        boolean success = "SUCCESS".equalsIgnoreCase(smsStatus);
                        results.put(csmsId, new Result(csmsId, success, success ? null : statusMessage));
                    }
                }
            }

            // যাদের ফলাফল smsinfo-তে পাওয়া যায়নি (পুরো request-i reject হলে), তাদের জন্য overall error বসানো
            String overallError = String.valueOf(response.getOrDefault("error_message", ""));
            for (Recipient r : batch) {
                results.putIfAbsent(r.csmsId(), new Result(r.csmsId(), false,
                        overallError.isBlank() ? "অজানা ত্রুটি" : overallError));
            }
        } catch (Exception e) {
            for (Recipient r : batch) {
                results.put(r.csmsId(), new Result(r.csmsId(), false, e.getMessage()));
            }
        }
        return results;
    }

    /** SMS body-র শুরুতে "{company}" আর তারপর নতুন লাইন বসায় (BTRC non-masking requirement), ইতিমধ্যে থাকলে দুবার বসে না। */
    private String withCompanyTag(String text) {
        if (text == null) {
            return text;
        }
        if (companyName == null || companyName.isBlank()) {
            return text;
        }
        String prefix = "{" + companyName.trim() + "}";
        // ট্যাগ প্রথম লাইনে, তারপর নতুন লাইনে আসল মেসেজ
        return text.startsWith(prefix) ? text : prefix + "\n" + text;
    }
}
