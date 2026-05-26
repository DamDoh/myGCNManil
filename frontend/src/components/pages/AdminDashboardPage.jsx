import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminDashboardLayout from './admin/AdminDashboardLayout';
import AdminDashboard from './admin/AdminDashboard';
import ModerationQueue from './admin/ModerationQueue';
import ReportDetail from './admin/ReportDetail';
import UsersManagement from './admin/UsersManagement';
import SecurityDashboard from './admin/SecurityDashboard';
import ModeratorCrisisDashboard from '../crisis/ModeratorCrisisDashboard';
import AdminAnalyticsPage from './admin/AdminAnalyticsPage';
import AdminPushSchedulerPage from './admin/AdminPushSchedulerPage';
import SystemConfigPanel from '../common/SystemConfigPanel';
import AdminRolesPage from './admin/AdminRolesPage';

const AdminConfigPage = () => (
  <div className="space-y-6">
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">System Configuration</h1>
      <p className="text-muted-foreground">Manage global platform settings, integrations, and operational parameters.</p>
    </div>
    <div className="bg-card border rounded-xl p-6">
      <SystemConfigPanel />
    </div>
  </div>
);

const AdminDashboardPage = () => {
  return (
    <Routes>
      <Route path="/" element={<AdminDashboardLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<UsersManagement />} />
        <Route path="roles" element={<AdminRolesPage />} />
        <Route path="moderation" element={<ModerationQueue />} />
        <Route path="moderation/:reportId" element={<ReportDetail />} />
        <Route path="security" element={<SecurityDashboard />} />
        <Route path="crisis" element={<ModeratorCrisisDashboard />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route path="push-scheduler" element={<AdminPushSchedulerPage />} />
        <Route path="config" element={<AdminConfigPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
};

export default AdminDashboardPage;
