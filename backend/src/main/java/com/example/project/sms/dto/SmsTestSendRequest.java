package com.example.project.sms.dto;

import lombok.Data;

@Data
public class SmsTestSendRequest {
    private String phone;
    private String message;
}
