package com.example.project.sms.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/** একটা broadcast-এর একজন recipient-এর জন্য আসলে কি পাঠানো হয়েছে এবং ফলাফল। */
@Entity
@Table(name = "sms_logs")
@Data
public class SmsLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "broadcast_id", nullable = false)
    private Long broadcastId;

    @Column(name = "registration_id", nullable = false)
    private Long registrationId;

    @Column(nullable = false)
    private String phone;

    @Column(name = "rendered_message", columnDefinition = "TEXT", nullable = false)
    private String renderedMessage;

    /** SUCCESS | FAILED */
    @Column(nullable = false)
    private String status;

    @Column(name = "error_message")
    private String errorMessage;

    @Column(name = "csms_id")
    private String csmsId;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }
}
