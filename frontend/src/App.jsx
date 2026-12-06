import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ArrowLeft, CircleOff, Home as HomeIcon } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { Home } from './components/Shell';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { InvitePage } from './pages/auth/InvitePage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { MenuManagementPage, PublicMenuPage } from './pages/MenuPage';
import { OrderPage } from './pages/OrderPage';
import { KitchenDashboard, WaiterDashboard } from './pages/Operations';
import { AdminAccountsPage, OwnerApplicationsPage, ProtectedRoute, RestaurantPage, SettingsPage, StaffPage, TablesPage, WorkspaceLayout, WorkspaceOverview } from './pages/Workspace';
import { CustomerDashboard } from './pages/CustomerDashboard';

const staffRoles = ['administrator', 'owner', 'manager', 'waiter', 'chef', 'cashier'];
const managementRoles = ['administrator', 'owner', 'manager'];

function InfoPage({ unauthorized = false }) {
  return <main className="info-page"><div className="info-card"><span className="info-icon"><CircleOff size={25} /></span><span className="eyebrow">{unauthorized ? 'ACCESS RESTRICTED' : 'PAGE NOT FOUND'}</span><h1>{unauthorized ? 'This area isn’t yours to enter.' : 'Looks like we missed a turn.'}</h1><p>{unauthorized ? 'Your account does not have permission to view this page. Contact your system administrator if you need access.' : 'The page you’re looking for may have moved or no longer exists.'}</p><Link className="button button-dark" to={unauthorized ? '/workspace' : '/'}>{unauthorized ? <><ArrowLeft size={16} /> Back to workspace</> : <><HomeIcon size={16} /> Go home</>}</Link></div></main>;
}

export default function App() {
  return <AuthProvider><ToastProvider><BrowserRouter><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/menu" element={<PublicMenuPage />} />
    <Route path="/order" element={<OrderPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/staff-invite" element={<InvitePage />} />
    <Route path="/unauthorized" element={<InfoPage unauthorized />} />
    <Route element={<ProtectedRoute roles={['customer']} />}>
      <Route path="/dashboard" element={<CustomerDashboard />} />
    </Route>
    <Route element={<ProtectedRoute roles={staffRoles} />}>
      <Route path="/workspace" element={<WorkspaceLayout />}>
        <Route index element={<WorkspaceOverview />} />
        <Route element={<ProtectedRoute roles={['administrator', 'owner', 'manager', 'waiter', 'cashier']} />}>
          <Route path="service" element={<WaiterDashboard />} />
        </Route>
        <Route element={<ProtectedRoute roles={['administrator', 'owner', 'manager', 'chef']} />}>
          <Route path="kitchen" element={<KitchenDashboard />} />
        </Route>
        <Route element={<ProtectedRoute roles={managementRoles} />}>
          <Route path="staff" element={<StaffPage />} />
          <Route path="menu" element={<MenuManagementPage />} />
          <Route path="restaurant" element={<RestaurantPage />} />
          <Route path="tables" element={<TablesPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route element={<ProtectedRoute roles={['administrator']} />}>
            <Route path="owners" element={<OwnerApplicationsPage />} />
            <Route path="administrators" element={<AdminAccountsPage />} />
          </Route>
        </Route>
      </Route>
    </Route>
    <Route path="*" element={<InfoPage />} />
  </Routes></BrowserRouter></ToastProvider></AuthProvider>;
}
