package com.example.project.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

/** Admin panel-e staff/volunteer account তালিকা দেখানোর জন্য — পাসওয়ার্ড থাকে না। */
@Data
@AllArgsConstructor
public class StaffDTO {
    private Long id;
    private String name;
    private String email;
    private String role;
}
