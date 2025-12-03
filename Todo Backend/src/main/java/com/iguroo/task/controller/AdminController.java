package com.iguroo.task.controller;

import com.iguroo.task.entity.User;
import com.iguroo.task.exception.ResourceNotFoundException;
import com.iguroo.task.exception.UserHasTasksException;
import com.iguroo.task.service.AdminService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/admin/users")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(adminService.getAllUsers());
    }

    @GetMapping("/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<User> getUserById(@PathVariable Long userId) {
        return ResponseEntity.ok(adminService.getUserById(userId));
    }

    @DeleteMapping("/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteUser(@PathVariable Long userId) {
        try {
            adminService.deleteUser(userId);
            return ResponseEntity.ok("✅ User deleted successfully.");
        } catch (Exception e) {
            return ResponseEntity.status(500).body("❌ Unable to delete user: " + e.getMessage());
        }
    }

    @DeleteMapping("/api/{id}")
    public ResponseEntity<?> deleteUserBy(@PathVariable("id") Long id,
            @RequestParam(name = "cascade", required = false, defaultValue = "false") boolean cascade) {
        try {
            adminService.deleteUserB(id, cascade);
            return ResponseEntity.noContent().build();
        } catch (UserHasTasksException ex) {
            // return 409 with task count so frontend can ask for confirm
            Map<String, Object> body = new HashMap<>();
            body.put("message", "User has tasks");
            body.put("taskCount", ex.getTaskCount());
            return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
        }
    }
}

