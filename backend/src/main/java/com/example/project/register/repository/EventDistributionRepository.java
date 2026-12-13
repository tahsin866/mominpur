package com.example.project.register.repository;

import com.example.project.register.model.EventDistribution;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EventDistributionRepository extends JpaRepository<EventDistribution, Long> {
    Optional<EventDistribution> findByRegistrationId(Long registrationId);

    List<EventDistribution> findByRegistrationIdIn(List<Long> registrationIds);
}
