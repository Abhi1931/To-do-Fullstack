package com.iguroo.task.repo;

import com.iguroo.task.entity.Task;
import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByUserId(Long userId);

    boolean existsByUserId(Long userId);

    long countByUserId(Long userId);

    @Modifying
    @Query("delete from Task t where t.user.id = :userId")
    int deleteByUserId(@Param("userId") Long userId);
}
