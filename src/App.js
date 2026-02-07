import React, { useState, useEffect, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import Column from './components/Column';
import TaskCard from './components/TaskCard';
import CreateTaskModal from './components/CreateTaskModal';
import Notification from './components/Notification';
import { fetchTasks, createTask, updateTaskStatus } from './services/api';

function App() {
  const [tasks, setTasks] = useState([]);
  const [activeTask, setActiveTask] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [notification, setNotification] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const statuses = ['To-Do', 'In-Progress', 'Done'];

  // Load tasks on mount
  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      setIsLoading(true);
      const response = await fetchTasks();
      if (response.success) {
        setTasks(response.data);
      }
    } catch (error) {
      showNotification('Failed to load tasks. Please refresh the page.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type, id: Date.now() });
  };

  const handleCreateTask = async (taskData) => {
    setIsCreatingTask(true);
    try {
      const response = await createTask(taskData);
      if (response.success) {
        setTasks((prevTasks) => [response.data, ...prevTasks]);
        showNotification('Task created successfully!', 'success');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to create task';
      showNotification(errorMessage, 'error');
      throw error;
    } finally {
      setIsCreatingTask(false);
    }
  };

  const handleDragStart = (event) => {
    const { active } = event;
    const task = tasks.find((t) => t._id === active.id);
    setActiveTask(task);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const taskId = active.id;
    const newStatus = over.id;

    const task = tasks.find((t) => t._id === taskId);
    if (!task) return;

    // If status hasn't changed, do nothing
    if (task.status === newStatus) return;

    // Store original state for rollback
    const originalStatus = task.status;
    const originalTasks = [...tasks];

    // OPTIMISTIC UPDATE: Update UI immediately
    setTasks((prevTasks) =>
      prevTasks.map((t) =>
        t._id === taskId ? { ...t, status: newStatus } : t
      )
    );

    try {
      // Attempt to update on backend
      const response = await updateTaskStatus(taskId, newStatus);

      if (response.success) {
        // Backend confirmed - update with server data to ensure consistency
        setTasks((prevTasks) =>
          prevTasks.map((t) =>
            t._id === taskId ? response.data : t
          )
        );
        showNotification(`Task moved to ${newStatus}`, 'success');
      }
    } catch (error) {
      // ROLLBACK LOGIC: Backend update failed
      console.error('Failed to update task status:', error);

      // Restore original state
      setTasks(originalTasks);

      // Handle different error types
      const errorData = error.response?.data;

      if (errorData?.validationError) {
        // Dependency validation failed
        showNotification(
          errorData.message || 'Cannot move to Done: Description must be longer than 20 characters',
          'warning'
        );
      } else if (error.response?.status === 404) {
        // Task not found
        showNotification('Task not found. Refreshing...', 'error');
        loadTasks(); // Reload to sync state
      } else if (error.response?.status >= 500) {
        // Server error
        showNotification(
          errorData?.message || 'Server error. Changes have been reverted.',
          'error'
        );
      } else {
        // Generic error
        showNotification(
          errorData?.message || 'Failed to update task. Changes reverted.',
          'error'
        );
      }
    }
  };

  const getTasksByStatus = useCallback(
    (status) => {
      return tasks.filter((task) => task.status === status);
    },
    [tasks]
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                ⚽ Match-Day Task Board
              </h1>
              <p className="text-gray-600">
                Manage your game day operations with drag-and-drop ease
              </p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-semibold shadow-md hover:shadow-lg flex items-center space-x-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>New Task</span>
            </button>
          </div>

          {/* Stats */}
          <div className="mt-6 grid grid-cols-3 gap-4">
            {statuses.map((status) => {
              const count = getTasksByStatus(status).length;
              return (
                <div key={status} className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
                  <div className="text-sm text-gray-600 mb-1">{status}</div>
                  <div className="text-2xl font-bold text-gray-900">{count}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Kanban Board */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-3 gap-6">
            {statuses.map((status) => (
              <Column
                key={status}
                status={status}
                tasks={getTasksByStatus(status)}
              />
            ))}
          </div>

          <DragOverlay>
            {activeTask ? (
              <div className="opacity-90 transform rotate-3 scale-105">
                <TaskCard task={activeTask} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreateTask={handleCreateTask}
        isLoading={isCreatingTask}
      />

      {/* Notifications */}
      {notification && (
        <Notification
          key={notification.id}
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}
    </div>
  );
}

export default App;
