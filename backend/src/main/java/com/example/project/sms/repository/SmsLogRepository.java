package com.example.project.sms.repository;

import com.example.project.sms.model.SmsLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SmsLogRepository extends JpaRepository<SmsLog, Long> {
    List<SmsLog> findByBroadcastId(Long broadcastId);
}
