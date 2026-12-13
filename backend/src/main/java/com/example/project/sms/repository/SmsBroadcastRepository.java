package com.example.project.sms.repository;

import com.example.project.sms.model.SmsBroadcast;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SmsBroadcastRepository extends JpaRepository<SmsBroadcast, Long> {
    List<SmsBroadcast> findAllByOrderByStartedAtDesc();
}
