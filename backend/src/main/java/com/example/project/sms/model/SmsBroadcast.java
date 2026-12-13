package com.example.project.sms.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * একটা "একবার পাঠানো" SMS broadcast রান — কে কবে কোন template পাঠিয়েছে এবং
 * কতজনকে সফল/ব্যর্থ হয়েছে তার সারাংশ। প্রতিটা recipient-এর বিস্তারিত থাকে
 * SmsLog-এ।
 */
@Entity
@Table(name = "sms_broadcasts")
@Data
public class SmsBroadcast {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String message;

    @Column(name = "total_recipients", nullable = false)
    private Integer totalRecipients = 0;

    @Column(name = "sent_count", nullable = false)
    private Integer sentCount = 0;

    @Column(name = "failed_count", nullable = false)
    private Integer failedCount = 0;

    /** RUNNING | COMPLETED | FAILED */
    @Column(nullable = false)
    private String status = "RUNNING";

    @Column(name = "created_by")
    private String createdBy;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;
}
