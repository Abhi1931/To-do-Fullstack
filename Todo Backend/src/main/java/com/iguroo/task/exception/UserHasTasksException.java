package com.iguroo.task.exception;

public class UserHasTasksException extends RuntimeException {
    private final long taskCount;

    public UserHasTasksException(String message, long taskCount) {
        super("User has tasks: " + message);
        this.taskCount = taskCount;
    }
    public UserHasTasksException(long taskCount) {
        super("User has tasks: " + taskCount);
        this.taskCount = taskCount;
    }

    public long getTaskCount() { return taskCount; }
}
