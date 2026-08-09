import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { InboxPage } from '@/features/inbox/InboxPage';
import { ListViewPage } from '@/features/views/ListView/ListViewPage';
import { BoardViewPage } from '@/features/views/BoardView/BoardViewPage';
import { ScheduleViewPage } from '@/features/views/ScheduleView/ScheduleViewPage';
import { TableViewPage } from '@/features/views/TableView/TableViewPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { WorkflowBuilderPage } from '@/features/workflows/WorkflowBuilderPage';
import { TaskCreateModal } from '@/features/tasks/TaskCreateModal';

export function App() {
  const [newTaskModalOpen, setNewTaskModalOpen] = useState(false);

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout onNewTask={() => setNewTaskModalOpen(true)} />}>
            <Route index element={<Navigate to="/workflows" replace />} />
            <Route path="workflows" element={<WorkflowBuilderPage />} />
            <Route path="inbox" element={<InboxPage />} />
            <Route path="list" element={<ListViewPage />} />
            <Route path="board" element={<BoardViewPage />} />
            <Route path="schedule" element={<ScheduleViewPage />} />
            <Route path="table" element={<TableViewPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>
      </Routes>
      <TaskCreateModal opened={newTaskModalOpen} onClose={() => setNewTaskModalOpen(false)} />
    </>
  );
}
