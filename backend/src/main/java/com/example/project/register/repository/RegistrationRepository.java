package com.example.project.register.repository;

import com.example.project.register.model.Registration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {
    // একই মোবাইল দিয়ে দ্বিতীয়বার যেন রেজিস্ট্রেশন না করতে পারে
    Optional<Registration> findByPhone(String phone);

    boolean existsByWhatsapp(String whatsapp);

    long countByStatus(String status);

    List<Registration> findByStatus(String status);

    List<Registration> findTop5ByOrderBySubmittedAtDesc();

    @Query("SELECT COUNT(r) FROM Registration r WHERE r.submittedAt >= :start AND r.submittedAt < :end")
    long countBySubmittedAtBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    /**
     * phone-এর শুরুতে "+" থাকলে সেটা query string-এর মধ্য দিয়ে আসার সময়
     * encoding layer-এ (browser/proxy/server) কখনো কখনো space বা missing হয়ে
     * যেতে পারে — তাই "+" ও space বাদ দিয়ে শুধু ডিজিট মিলিয়ে খোঁজা হয়, যেন
     * ইনপুট যেভাবেই আসুক না কেন সঠিক রেজিস্ট্রেশন পাওয়া যায়।
     */
    @Query("SELECT r FROM Registration r WHERE REPLACE(REPLACE(r.phone, '+', ''), ' ', '') = REPLACE(REPLACE(:phone, '+', ''), ' ', '')")
    Optional<Registration> findByPhoneNormalized(@Param("phone") String phone);
}