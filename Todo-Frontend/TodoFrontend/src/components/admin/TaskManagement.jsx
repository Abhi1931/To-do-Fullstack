import React, { useState, useEffect } from "react";
import {
    Container,
    Table,
    Button,
    Modal,
    Form,
    Alert,
    Row,
    Col,
} from "react-bootstrap";
import { FaTasks, FaTrashAlt, FaEdit, FaPlusCircle } from "react-icons/fa";
import { taskService } from "../../services/taskService";
import { userService } from "../../services/userService";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";


const TaskManagement = () => {
    const [tasks, setTasks] = useState([]);
    const [users, setUsers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editModal, setEditModal] = useState(false);
    const [newTask, setNewTask] = useState({ task: "", assignedTo: "" });
    const [editTask, setEditTask] = useState(null);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [isLoading, setIsLoading] = useState(false);

    // Columns definition for Kanban
    const columns = {
        PENDING: { title: "Pending", color: "warning" },
        IN_PROGRESS: { title: "In Progress", color: "primary" },
        COMPLETED: { title: "Completed", color: "success" },
    };

    useEffect(() => {
        fetchTasks();
        fetchUsers();
    }, []);

    const fetchTasks = async () => {
        setIsLoading(true);
        try {
            const taskList = await taskService.getAllTasks();
            // ensure consistent status naming if backend uses different case
            const normalized = (taskList || []).map((t) => ({
                ...t,
                status: (t.status || "PENDING").toString(),
            }));
            setTasks(normalized);
            setError(null);
        } catch (err) {
            console.error(err);
            setError("Failed to fetch tasks. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const fetchUsers = async () => {
        try {
            const userList = await userService.getAllUsers();
            setUsers(userList || []);
        } catch (err) {
            console.error(err);
            setError("Failed to fetch users. Please try again.");
        }
    };

    const clearMessages = () => {
        setTimeout(() => {
            setSuccessMessage("");
            setError(null);
        }, 3000);
    };

    const handleDeleteTask = async (taskId) => {
        if (!window.confirm("Are you sure you want to delete this task?")) return;
        try {
            await taskService.deleteTask(taskId);
            setSuccessMessage("Task deleted successfully!");
            fetchTasks();
            clearMessages();
        } catch (err) {
            console.error(err);
            setError("Failed to delete task. Please try again.");
            clearMessages();
        }
    };

    const handleCreateTask = async (e) => {
        e.preventDefault();
        if (!newTask.assignedTo) {
            setError("Please select a user.");
            clearMessages();
            return;
        }

        const taskData = {
            task: newTask.task,
            userId: newTask.assignedTo,
            status: "PENDING",
        };

        try {
            await taskService.createOrAssignTask(taskData);
            setSuccessMessage("Task created and assigned successfully!");
            setShowModal(false);
            setNewTask({ task: "", assignedTo: "" });
            fetchTasks();
            clearMessages();
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || "Failed to create task. Please try again.");
            clearMessages();
        }
    };

    const handleEditClick = (task) => {
        setEditTask({
            id: task.id,
            task: task.task,
            assignedTo: task.user?.id || "",
            status: task.status || "PENDING",
        });
        setEditModal(true);
        setError(null);
    };

    const handleEditTask = async (e) => {
        e.preventDefault();
        if (!editTask) return;

        if (!editTask.assignedTo) {
            setError("Please select a user.");
            clearMessages();
            return;
        }

        try {
            const updatedTask = {
                task: editTask.task,
                userId: editTask.assignedTo,
                status: editTask.status,
            };

            await taskService.updateTask(editTask.id, updatedTask);
            setSuccessMessage("Task updated successfully!");
            setEditModal(false);
            setEditTask(null);
            fetchTasks();
            clearMessages();
        } catch (err) {
            console.error(err);
            setError("Failed to update task. Please try again.");
            clearMessages();
        }
    };

    // Status badge helper (color-coded)
    const getStatusBadge = (status) => {
        switch (status) {
            case "PENDING":
                return <span className="badge bg-warning text-dark">PENDING</span>;
            case "ON_PROGRESS":
            case "ON PROGRESS":
                // support both naming conventions
                return <span className="badge bg-primary">ON PROGRESS</span>;
            case "COMPLETED":
                return <span className="badge bg-success">COMPLETED</span>;
            default:
                return <span className="badge bg-secondary">{status}</span>;
        }
    };

    // Filtered tasks for the table
    const filteredTasks = tasks.filter((task) => {
        if (statusFilter === "ALL") return true;
        return task.status === statusFilter;
    });

    // Group tasks for Kanban
    const groupedTasks = {
        PENDING: tasks.filter((t) => t.status === "PENDING"),
        IN_PROGRESS: tasks.filter((t) => t.status === "ON_PROGRESS"),
        COMPLETED: tasks.filter((t) => t.status === "COMPLETED"),
    };

    // Drag and drop handler
    const onDragEnd = async (result) => {
        const { destination, source, draggableId } = result;
        if (!destination) return;

        const sourceId = source.droppableId;
        const destId = destination.droppableId;

        if (sourceId === destId) return; // no status change

        const taskId = draggableId;
        const newStatus = destId; // droppableId matches status key (PENDING, IN_PROGRESS, COMPLETED)

        try {
            // optimistic update locally
            setTasks((prev) =>
                prev.map((t) => (String(t.id) === String(taskId) ? { ...t, status: newStatus } : t))
            );

            // update backend — only send the changed field to keep it small
            await taskService.updateTask(taskId, { status: newStatus });

            setSuccessMessage("Task status updated!");
            clearMessages();
            // optionally re-fetch to keep server as source of truth
            fetchTasks();
        } catch (err) {
            console.error("Failed to update status:", err);
            setError("Failed to update status. Please try again.");
            // revert optimistic
            fetchTasks();
            clearMessages();
        }
    };

    return (
        <Container className="mt-5">
            <h2 className="mb-4 text-center text-success fw-bold d-flex align-items-center justify-content-center">
                <FaTasks className="me-2 text-warning" size={35} /> Task Management
            </h2>

            {successMessage && <Alert variant="success" className="text-center">{successMessage}</Alert>}
            {error && <Alert variant="danger" className="text-center">{error}</Alert>}

            <Row className="align-items-center mb-3">
                <Col>
                    <div className="d-flex gap-2">
                        <Button
                            variant={statusFilter === "ALL" ? "dark" : "outline-dark"}
                            onClick={() => setStatusFilter("ALL")}
                            size="sm"
                        >
                            All
                        </Button>
                        <Button
                            variant={statusFilter === "PENDING" ? "warning" : "outline-warning"}
                            onClick={() => setStatusFilter("PENDING")}
                            size="sm"
                        >
                            Pending
                        </Button>
                        <Button
                            variant={statusFilter === "ON_PROGRESS" ? "primary" : "outline-primary"}
                            onClick={() => setStatusFilter("ON_PROGRESS")}
                            size="sm"
                        >
                            On Progress
                        </Button>
                        <Button
                            variant={statusFilter === "COMPLETED" ? "success" : "outline-success"}
                            onClick={() => setStatusFilter("COMPLETED")}
                            size="sm"
                        >
                            Completed
                        </Button>
                    </div>
                </Col>

                <Col className="text-end">
                    <Button
                        variant="primary"
                        className="fw-bold d-flex align-items-center gap-2"
                        onClick={() => setShowModal(true)}
                    >
                        <FaPlusCircle /> Create Task
                    </Button>
                </Col>
            </Row>

            {/* Table view */}
            <Table striped bordered hover responsive className="shadow-sm text-center">
                <thead className="bg-light">
                <tr>
                    <th className="fw-bold">ID</th>
                    <th className="fw-bold">Task</th>
                    <th className="fw-bold">Assigned To</th>
                    <th className="fw-bold">Status</th>
                    <th className="fw-bold">Actions</th>
                </tr>
                </thead>
                <tbody>
                {isLoading ? (
                    <tr>
                        <td colSpan="5">Loading...</td>
                    </tr>
                ) : filteredTasks.length === 0 ? (
                    <tr>
                        <td colSpan="5">No tasks found.</td>
                    </tr>
                ) : (
                    filteredTasks.map((task) => (
                        <tr key={task.id}>
                            <td>{task.id}</td>
                            <td>{task.task}</td>
                            <td className="fw-bold">{task.user?.username || "Unassigned"}</td>
                            <td>{getStatusBadge(task.status)}</td>
                            <td className="d-flex justify-content-center gap-2">
                                <Button
                                    variant="warning"
                                    size="sm"
                                    className="d-flex align-items-center gap-2"
                                    onClick={() => handleEditClick(task)}
                                >
                                    <FaEdit /> Edit
                                </Button>
                                <Button
                                    variant="danger"
                                    size="sm"
                                    className="d-flex align-items-center gap-2"
                                    onClick={() => handleDeleteTask(task.id)}
                                >
                                    <FaTrashAlt /> Delete
                                </Button>
                            </td>
                        </tr>
                    ))
                )}
                </tbody>
            </Table>

            {/* Kanban Board */}
            <h4 className="mt-4 mb-3">Kanban Board</h4>
            <DragDropContext onDragEnd={onDragEnd}>
                <div className="d-flex justify-content-between gap-3">
                    {Object.keys(columns).map((colKey) => (
                        <Droppable droppableId={colKey} key={colKey}>
                            {(provided, snapshot) => (
                                <div
                                    ref={provided.innerRef}
                                    {...provided.droppableProps}
                                    className="p-3 rounded"
                                    style={{
                                        width: "32%",
                                        minHeight: "220px",
                                        background: snapshot.isDraggingOver ? "#f1f5f9" : "#f8f9fa",
                                    }}
                                >
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <h5 className={`mb-0 text-${columns[colKey].color}`}>{columns[colKey].title}</h5>
                                        <span className="badge bg-light text-muted">
                      {groupedTasks[colKey]?.length || 0}
                    </span>
                                    </div>

                                    {(groupedTasks[colKey] || []).map((task, index) => (
                                        <Draggable key={String(task.id)} draggableId={String(task.id)} index={index}>
                                            {(provided, snapshot) => (
                                                <div
                                                    ref={provided.innerRef}
                                                    {...provided.draggableProps}
                                                    {...provided.dragHandleProps}
                                                    className="p-2 mb-2 bg-white rounded shadow-sm"
                                                    style={{
                                                        userSelect: "none",
                                                        ...provided.draggableProps.style,
                                                        boxShadow: snapshot.isDragging ? "0 4px 10px rgba(0,0,0,0.15)" : "none",
                                                    }}
                                                >
                                                    <div className="d-flex justify-content-between align-items-start">
                                                        <div>
                                                            <div className="fw-bold">{task.task}</div>
                                                            <div className="text-muted small">{task.user?.username || "Unassigned"}</div>
                                                        </div>
                                                        <div>{getStatusBadge(task.status)}</div>
                                                    </div>
                                                </div>
                                            )}
                                        </Draggable>
                                    ))}

                                    {provided.placeholder}
                                </div>
                            )}
                        </Droppable>
                    ))}
                </div>
            </DragDropContext>

            {/* Task Creation Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Create Task</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleCreateTask}>
                        <Form.Group className="mb-3">
                            <Form.Label>Task</Form.Label>
                            <Form.Control
                                type="text"
                                required
                                placeholder="Enter task title"
                                value={newTask.task}
                                onChange={(e) => setNewTask({ ...newTask, task: e.target.value })}
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Assign To</Form.Label>
                            <Form.Control
                                as="select"
                                required
                                value={newTask.assignedTo}
                                onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
                            >
                                <option value="">Select User</option>
                                {users.map((user) => (
                                    <option key={user.id} value={user.id}>
                                        {user.username}
                                    </option>
                                ))}
                            </Form.Control>
                        </Form.Group>

                        <div className="text-end">
                            <Button variant="secondary" onClick={() => setShowModal(false)} className="me-2">
                                Cancel
                            </Button>
                            <Button variant="primary" type="submit">
                                Create Task
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* Edit Task Modal */}
            <Modal show={editModal} onHide={() => setEditModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Edit Task</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleEditTask}>
                        <Form.Group className="mb-3">
                            <Form.Label>Task</Form.Label>
                            <Form.Control
                                type="text"
                                required
                                value={editTask?.task || ""}
                                onChange={(e) => setEditTask({ ...editTask, task: e.target.value })}
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Status</Form.Label>
                            <Form.Control
                                as="select"
                                value={editTask?.status || "PENDING"}
                                onChange={(e) => setEditTask({ ...editTask, status: e.target.value })}
                            >
                                <option value="PENDING">PENDING</option>
                                <option value="ON_PROGRESS">ON_PROGRESS</option>
                                <option value="COMPLETED">COMPLETED</option>
                            </Form.Control>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Assign To</Form.Label>
                            <Form.Control
                                as="select"
                                value={editTask?.assignedTo || ""}
                                onChange={(e) => setEditTask({ ...editTask, assignedTo: e.target.value })}
                            >
                                <option value="">Select User</option>
                                {users.map((user) => (
                                    <option key={user.id} value={user.id}>
                                        {user.username}
                                    </option>
                                ))}
                            </Form.Control>
                        </Form.Group>

                        <div className="text-end">
                            <Button variant="secondary" onClick={() => setEditModal(false)} className="me-2">
                                Cancel
                            </Button>
                            <Button variant="primary" type="submit">
                                Update Task
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>
        </Container>
    );
};

export default TaskManagement;