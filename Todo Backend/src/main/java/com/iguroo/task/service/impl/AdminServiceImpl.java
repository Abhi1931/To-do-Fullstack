package com.iguroo.task.service.impl;

import com.iguroo.task.entity.User;
import com.iguroo.task.exception.ResourceNotFoundException;
import com.iguroo.task.exception.TodoApiException;
import com.iguroo.task.exception.UserHasTasksException;
import com.iguroo.task.repo.TaskRepository;
import com.iguroo.task.repo.UserRepository;
import com.iguroo.task.service.AdminService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
public class AdminServiceImpl implements AdminService {

    private final UserRepository userRepository;
    private final TaskRepository taskRepository; // tasks table repository
    private final PlatformTransactionManager txManager;

    public AdminServiceImpl(UserRepository userRepository,TaskRepository taskRepository,PlatformTransactionManager txManager) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.txManager = txManager;
    }

    @Override
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Override
    public User getUserById(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new TodoApiException(HttpStatus.NOT_FOUND, "User not found"));
    }

    @Override
    public void deleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new TodoApiException(HttpStatus.NOT_FOUND, "User not found"));

        userRepository.delete(user);
    }




    @Override
    public long countTasksByUser(Long userId) {
        return taskRepository.countByUserId(userId);
    }

    @Override
    @Transactional
    public void deleteUserB(Long userId, boolean cascade) {
        // confirm user exists
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        long taskCount = taskRepository.countByUserId(userId);

        if (taskCount > 0 && !cascade) {
            throw new UserHasTasksException("User has tasks", taskCount);
        }

        if (taskCount > 0 && cascade) {

           int deleted = taskRepository.deleteByUserId(userId);
            log.info("Deleted {} tasks for user id{}", deleted, userId);
            userRepository.deleteById(userId);
            return;
        }

        // no tasks -> simple delete
        userRepository.deleteById(userId);
    }
}

