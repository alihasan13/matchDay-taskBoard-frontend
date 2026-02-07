import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import TaskCard from './TaskCard';

const Column = ({ status, tasks, color }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });

  const columnColors = {
    'To-Do': 'bg-blue-50 border-blue-200',
    'In-Progress': 'bg-yellow-50 border-yellow-200',
    'Done': 'bg-green-50 border-green-200',
  };

  const headerColors = {
    'To-Do': 'bg-blue-500',
    'In-Progress': 'bg-yellow-500',
    'Done': 'bg-green-500',
  };

  return (
    <div className="flex flex-col h-full">
      <div className={`${headerColors[status]} text-white px-4 py-3 rounded-t-lg`}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{status}</h2>
          <span className="bg-white bg-opacity-30 px-3 py-1 rounded-full text-sm font-semibold">
            {tasks.length}
          </span>
        </div>
      </div>
      
      <div
        ref={setNodeRef}
        className={`flex-1 p-4 border-2 border-t-0 rounded-b-lg transition-colors ${
          columnColors[status]
        } ${isOver ? 'border-blue-400 bg-blue-100' : ''}`}
        style={{ minHeight: '500px' }}
      >
        <SortableContext
          items={tasks.map((task) => task._id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-gray-400 text-sm">
              <div className="text-center">
                <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                <p>No tasks yet</p>
                <p className="text-xs mt-1">Drag tasks here</p>
              </div>
            </div>
          ) : (
            tasks.map((task) => <TaskCard key={task._id} task={task} />)
          )}
        </SortableContext>
      </div>
    </div>
  );
};

export default Column;
