package com.example.project.register.service;

import com.example.project.register.dto.EventDistributionDTO;
import com.example.project.register.model.EventDistribution;
import com.example.project.register.model.Registration;
import com.example.project.register.repository.EventDistributionRepository;
import com.example.project.register.repository.RegistrationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * ১৬ ডিসেম্বরের Badge/Crest বিতরণ — বুথ নির্ধারণ, লুকআপ, বিতরণ, লাইভ হিসাব।
 * কোনো অ্যাকাউন্ট কোনো নির্দিষ্ট বুথের সাথে বাঁধা নেই — যেকোনো ADMIN/VOLUNTEER
 * অ্যাকাউন্ট যেকোনো বুথ থেকে যেকোনো অংশগ্রহণকারীকে বিতরণ করতে পারবে।
 */
@Service
public class EventDistributionService {

    private static final int BOOTH_COUNT = 5;

    @Autowired
    private EventDistributionRepository eventDistributionRepository;

    @Autowired
    private RegistrationRepository registrationRepository;

    public EventDistributionDTO lookupByPhone(String phone) {
        // প্রথমে +/space mismatch সামলে হুবহু DB ফরম্যাটে মেলানো হয় (বিদেশি নম্বরের জন্য),
        // না পেলে BD লোকাল ফরম্যাটে normalize করে আবার চেষ্টা (শুরুর 0/880 prefix মিসিং হলে)।
        Registration registration = registrationRepository.findByPhoneNormalized(phone.trim())
                .or(() -> registrationRepository.findByPhone(normalizePhone(phone)))
                .orElseThrow(() -> new RuntimeException("এই মোবাইল নম্বরে কোনো রেজিস্ট্রেশন পাওয়া যায়নি।"));
        if (!"APPROVED".equals(registration.getStatus())) {
            throw new RuntimeException("এই রেজিস্ট্রেশন এখনো অনুমোদিত হয়নি।");
        }
        EventDistribution distribution = eventDistributionRepository
                .findByRegistrationId(registration.getId())
                .orElse(null);
        return toDto(registration, distribution);
    }

    /**
     * বুথ অনুযায়ী বুথ+সিরিয়াল সাজানো পূর্ণ তালিকা — Badge/Crest আগে থেকে
     * বুথ ও সিরিয়াল অনুযায়ী সাজিয়ে রাখার জন্য Export (PDF/Excel) করতে।
     */
    public List<EventDistributionDTO> getFullList() {
        Map<Long, Registration> registrationById = registrationRepository.findAll().stream()
                .collect(java.util.stream.Collectors.toMap(Registration::getId, r -> r));

        return eventDistributionRepository.findAll().stream()
                .filter(d -> d.getBoothNumber() != null)
                .sorted(Comparator.comparing(EventDistribution::getBoothNumber)
                        .thenComparing(EventDistribution::getSerialNumber))
                .map(d -> {
                    Registration r = registrationById.get(d.getRegistrationId());
                    return r == null ? null : toDto(r, d);
                })
                .filter(dto -> dto != null)
                .toList();
    }

    public EventDistributionDTO lookupByRegistrationId(Long registrationId) {
        Registration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new RuntimeException("রেজিস্ট্রেশন খুঁজে পাওয়া যায়নি।"));
        EventDistribution distribution = eventDistributionRepository
                .findByRegistrationId(registrationId)
                .orElse(null);
        return toDto(registration, distribution);
    }

    @Transactional
    public EventDistributionDTO distributeBadge(Long registrationId) {
        EventDistribution distribution = eventDistributionRepository.findByRegistrationId(registrationId)
                .orElseThrow(() -> new RuntimeException("এখনো বুথ নির্ধারণ হয়নি — আগে বুথ নির্ধারণ করতে হবে।"));
        if (distribution.isBadgeDistributed()) {
            throw new RuntimeException(
                    "ইতিমধ্যে ব্যাজ দেওয়া হয়েছে। সময়: " + distribution.getBadgeDistributedAt());
        }
        distribution.setBadgeDistributed(true);
        distribution.setBadgeDistributedAt(LocalDateTime.now());
        distribution.setBadgeDistributedBy(currentUser());
        eventDistributionRepository.save(distribution);

        Registration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new RuntimeException("রেজিস্ট্রেশন খুঁজে পাওয়া যায়নি।"));
        return toDto(registration, distribution);
    }

    @Transactional
    public EventDistributionDTO distributeCrest(Long registrationId) {
        EventDistribution distribution = eventDistributionRepository.findByRegistrationId(registrationId)
                .orElseThrow(() -> new RuntimeException("এখনো বুথ নির্ধারণ হয়নি — আগে বুথ নির্ধারণ করতে হবে।"));
        if (!distribution.isBadgeDistributed()) {
            throw new RuntimeException("আগে ব্যাজ দিতে হবে, তারপর ক্রেস্ট দেওয়া যাবে।");
        }
        if (distribution.isCrestDistributed()) {
            throw new RuntimeException(
                    "ইতিমধ্যে ক্রেস্ট দেওয়া হয়েছে। সময়: " + distribution.getCrestDistributedAt());
        }
        distribution.setCrestDistributed(true);
        distribution.setCrestDistributedAt(LocalDateTime.now());
        distribution.setCrestDistributedBy(currentUser());
        eventDistributionRepository.save(distribution);

        Registration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new RuntimeException("রেজিস্ট্রেশন খুঁজে পাওয়া যায়নি।"));
        return toDto(registration, distribution);
    }

    /**
     * শুধু ADMIN চালাবে, একবারই — সব APPROVED রেজিস্ট্রেশনকে অধ্যয়ন-শেষের
     * বছর (studyTo) অনুযায়ী আগে বছর-ভিত্তিক গ্রুপ করে, তারপর সেই গ্রুপগুলোকে
     * (পুরো গ্রুপ, কখনো ভেঙে না) ৫টি বুথে প্রায়-সমান ভাগে ভাগ করে — একই
     * পাসিং ইয়ারের কেউ দুই বুথে পড়বে না, এর জন্য বুথের আকার কিছুটা
     * কম-বেশি হতে পারে। বিতরণ শুরু হয়ে গেলে (কারো badge/crest দেওয়া হয়ে
     * গেলে) আর চালানো যাবে না — নাহলে বুথ বদলে গিয়ে বিভ্রান্তি তৈরি হবে।
     */
    @Transactional
    public Map<String, Object> assignBooths() {
        List<EventDistribution> existing = eventDistributionRepository.findAll();
        boolean alreadyStarted = existing.stream()
                .anyMatch(d -> d.isBadgeDistributed() || d.isCrestDistributed());
        if (alreadyStarted) {
            throw new RuntimeException(
                    "বিতরণ ইতিমধ্যে শুরু হয়ে গেছে — এখন আর বুথ পুনরায় নির্ধারণ করা যাবে না।");
        }

        List<Registration> approved = registrationRepository.findAll().stream()
                .filter(r -> "APPROVED".equals(r.getStatus()))
                .sorted(Comparator.comparingInt((Registration r) -> parseYear(r.getStudyTo()))
                        .thenComparing(Registration::getId))
                .toList();

        // একই পাসিং ইয়ারের সবাইকে একটা গ্রুপ হিসেবে রাখা হচ্ছে — কোনো বছর দুই বুথে ভাগ হবে না
        Map<Integer, List<Registration>> byYear = new LinkedHashMap<>();
        for (Registration r : approved) {
            byYear.computeIfAbsent(parseYear(r.getStudyTo()), k -> new ArrayList<>()).add(r);
        }
        List<Map.Entry<Integer, List<Registration>>> yearGroups = new ArrayList<>(byYear.entrySet());

        Map<Long, EventDistribution> existingByRegistration = new LinkedHashMap<>();
        for (EventDistribution d : existing) {
            existingByRegistration.put(d.getRegistrationId(), d);
        }

        int total = approved.size();
        int remainingTotal = total;
        int remainingBooths = BOOTH_COUNT;
        int groupIndex = 0;

        Map<String, Object> boothSummary = new LinkedHashMap<>();

        for (int booth = 1; booth <= BOOTH_COUNT; booth++) {
            double target = remainingBooths > 0 ? (double) remainingTotal / remainingBooths : 0;
            int currentSum = 0;
            Integer fromYear = null;
            Integer toYear = null;
            List<Registration> boothRegistrations = new ArrayList<>();

            while (groupIndex < yearGroups.size()) {
                Map.Entry<Integer, List<Registration>> group = yearGroups.get(groupIndex);
                int groupSize = group.getValue().size();

                boolean takeGroup;
                if (currentSum == 0) {
                    takeGroup = true; // প্রতিটা বুথে অন্তত একটা বছর-গ্রুপ থাকবে
                } else if (booth == BOOTH_COUNT) {
                    takeGroup = true; // শেষ বুথ যা বাকি থাকে সব নিয়ে নেবে
                } else {
                    double diffIfTaken = Math.abs((currentSum + groupSize) - target);
                    double diffIfStopped = Math.abs(currentSum - target);
                    takeGroup = diffIfTaken <= diffIfStopped;
                }

                if (!takeGroup) break;

                if (fromYear == null) fromYear = group.getKey();
                toYear = group.getKey();
                boothRegistrations.addAll(group.getValue());
                currentSum += groupSize;
                groupIndex++;
            }

            // কোন booth-এ কে পড়বে তা পাসিং ইয়ার দিয়ে ঠিক হয়, কিন্তু booth-এর
            // ভেতরে serial number খোঁজা/সাজানো সহজ করতে ID অনুযায়ী ascending —
            // পাসিং ইয়ার দিয়ে না।
            boothRegistrations.sort(Comparator.comparing(Registration::getId));

            int serial = 1;
            for (Registration registration : boothRegistrations) {
                EventDistribution distribution = existingByRegistration.getOrDefault(
                        registration.getId(), new EventDistribution());
                distribution.setRegistrationId(registration.getId());
                distribution.setBoothNumber(booth);
                distribution.setSerialNumber(serial++);
                eventDistributionRepository.save(distribution);
            }

            Map<String, Object> boothInfo = new LinkedHashMap<>();
            boothInfo.put("count", boothRegistrations.size());
            boothInfo.put("fromYear", fromYear);
            boothInfo.put("toYear", toYear);
            boothSummary.put("booth" + booth, boothInfo);

            remainingTotal -= currentSum;
            remainingBooths--;
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalAssigned", total);
        result.put("boothBreakdown", boothSummary);
        return result;
    }

    public Map<String, Object> getStats() {
        List<EventDistribution> all = eventDistributionRepository.findAll();

        Map<Long, Integer> yearByRegistration = registrationRepository.findAll().stream()
                .collect(java.util.stream.Collectors.toMap(Registration::getId, r -> parseYear(r.getStudyTo())));

        long badgeGiven = all.stream().filter(EventDistribution::isBadgeDistributed).count();
        long crestGiven = all.stream().filter(EventDistribution::isCrestDistributed).count();
        long badgeButNoCrest = all.stream()
                .filter(d -> d.isBadgeDistributed() && !d.isCrestDistributed())
                .count();
        long neitherGiven = all.stream()
                .filter(d -> !d.isBadgeDistributed() && !d.isCrestDistributed())
                .count();

        Map<Integer, List<EventDistribution>> byBooth = new LinkedHashMap<>();
        for (EventDistribution d : all) {
            if (d.getBoothNumber() == null) continue;
            byBooth.computeIfAbsent(d.getBoothNumber(), k -> new ArrayList<>()).add(d);
        }

        List<Map<String, Object>> boothStats = new ArrayList<>();
        for (int booth = 1; booth <= BOOTH_COUNT; booth++) {
            List<EventDistribution> boothList = byBooth.getOrDefault(booth, List.of());
            Map<String, Object> stat = new LinkedHashMap<>();
            stat.put("booth", booth);
            stat.put("assigned", boothList.size());
            stat.put("badgeGiven", boothList.stream().filter(EventDistribution::isBadgeDistributed).count());
            stat.put("crestGiven", boothList.stream().filter(EventDistribution::isCrestDistributed).count());
            stat.put("fromYear", boothList.stream()
                    .map(d -> yearByRegistration.get(d.getRegistrationId()))
                    .filter(y -> y != null)
                    .min(Integer::compareTo).orElse(null));
            stat.put("toYear", boothList.stream()
                    .map(d -> yearByRegistration.get(d.getRegistrationId()))
                    .filter(y -> y != null)
                    .max(Integer::compareTo).orElse(null));
            boothStats.add(stat);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalAssigned", all.size());
        result.put("badgeGiven", badgeGiven);
        result.put("badgeNotGiven", all.size() - badgeGiven);
        result.put("crestGiven", crestGiven);
        result.put("crestNotGiven", all.size() - crestGiven);
        result.put("badgeButNoCrest", badgeButNoCrest);
        result.put("neitherGiven", neitherGiven);
        result.put("boothStats", boothStats);
        return result;
    }

    private String normalizePhone(String phone) {
        if (phone == null) return "";
        String digits = phone.replaceAll("[^0-9]", "");
        if (digits.startsWith("880")) {
            return "0" + digits.substring(3);
        }
        if (digits.startsWith("0")) {
            return digits;
        }
        return "0" + digits;
    }

    private int parseYear(String value) {
        try {
            return Integer.parseInt(value.trim());
        } catch (Exception e) {
            return Integer.MAX_VALUE;
        }
    }

    private EventDistributionDTO toDto(Registration registration, EventDistribution distribution) {
        EventDistributionDTO dto = new EventDistributionDTO();
        dto.setRegistrationId(registration.getId());
        dto.setName(registration.getName());
        dto.setPhone(registration.getPhone());
        dto.setStudyFrom(registration.getStudyFrom());
        dto.setStudyTo(registration.getStudyTo());
        dto.setGuestCount(registration.getGuestCount() != null ? registration.getGuestCount() : 0);

        if (distribution != null) {
            dto.setBoothNumber(distribution.getBoothNumber());
            dto.setSerialNumber(distribution.getSerialNumber());
            dto.setBadgeDistributed(distribution.isBadgeDistributed());
            dto.setBadgeDistributedAt(distribution.getBadgeDistributedAt());
            dto.setCrestDistributed(distribution.isCrestDistributed());
            dto.setCrestDistributedAt(distribution.getCrestDistributedAt());
        }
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
