package com.example.project.register.dto;

import lombok.Data;

import java.time.LocalDateTime;

/** Check-in/বিতরণ পেজে দেখানোর জন্য — Registration + EventDistribution একসাথে। */
@Data
public class EventDistributionDTO {
    private Long registrationId;
    private String name;
    private String phone;
    private String studyFrom;
    private String studyTo;
    private Integer guestCount;

    private Integer boothNumber;
    private Integer serialNumber;

    private boolean badgeDistributed;
    private LocalDateTime badgeDistributedAt;

    private boolean crestDistributed;
    private LocalDateTime crestDistributedAt;
}
