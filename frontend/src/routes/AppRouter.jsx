import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Home } from '../components/Shell';
import { WorkspaceOverview, StaffPage, RestaurantPage, TablesPage, SettingsPage, OwnerApplicationsPage, AdminAccountsPage } from '../pages/Workspace';
import { CustomerDashboard } from '../pages/CustomerDashboard';
import { PublicMenuPage, MenuManagementPage } from '../pages/MenuPage';
import { OrderPage } from '../pages/OrderPage';
import { KitchenDashboard, WaiterDashboard } from '../pages/Operations';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { InvitePage } from '../pages/auth/InvitePage';
import { OtpVerificationPage } from '../pages/auth/OtpVerificationPage';
import { DemoAccessPage } from '../pages/auth/DemoAccessPage';
import { AboutPage, ContactPage, CustomerMenuPage, FoodDetailPage, OffersPage } from '../pages/public/PublicPages';
import { CustomerCartPage, CustomerOrderHistoryPage, CustomerOverviewPage, CustomerProfilePage, CustomerTrackingPage, CheckoutPage, OrderConfirmationPage, RewardsPage } from '../pages/customer/CustomerCommercePages';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { RoleLayout } from '../layouts/RoleLayout';
import { MockWorkspacePage } from '../pages/shared/MockWorkspacePage';
import { ManagerScreen } from '../pages/manager/ManagerPages';
import { WaiterScreen } from '../pages/waiter/WaiterPages';
import { ChefScreen } from '../pages/chef/ChefPages';
import { CashierScreen } from '../pages/cashier/CashierPages';
import { AdminScreen } from '../pages/admin/AdminPages';
import { STAFF_ROLES, MANAGEMENT_ROLES } from '../constants/roles';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { UnauthorizedPage, NotFoundPage, ServerErrorPage } from '../pages/errors/ErrorPages';

function PaymentPreviewPage() {
  return <main className="ui-error-page"><section><span className="ui-error-code">DEMO</span><h1>Payments aren’t connected.</h1><p>This frontend preview never accepts card data or reports a fake payment success. Payment processing will be added only with a future, secure integration.</p><Link className="ui-button ui-button-primary" to="/customer/cart">Return to cart <ArrowRight size={16} /></Link></section></main>;
}

function DemoAwarePage({ component: LivePage, moduleKey }) {
  const { user } = useAuth();
  return user?.isDemo ? <MockWorkspacePage moduleKey={moduleKey} /> : <LivePage />;
}

export function AppRouter() {
  return <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/offers" element={<OffersPage />} />
    <Route path="/contact" element={<ContactPage />} />
    <Route path="/menu" element={<PublicMenuPage />} />
    <Route path="/food/:itemId" element={<FoodDetailPage />} />
    <Route path="/order" element={<OrderPage />} />
    <Route path="/demo" element={<DemoAccessPage />} />
    <Route path="/payment-preview" element={<PaymentPreviewPage />} />
    <Route path="/login" element={<PublicRoute guestOnly><LoginPage /></PublicRoute>} />
    <Route path="/register" element={<PublicRoute guestOnly><RegisterPage /></PublicRoute>} />
    <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
    <Route path="/reset-password" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />
    <Route path="/verify-otp" element={<PublicRoute><OtpVerificationPage /></PublicRoute>} />
    <Route path="/staff-invite" element={<PublicRoute><InvitePage /></PublicRoute>} />
    <Route path="/unauthorized" element={<UnauthorizedPage />} />
    <Route path="/not-found" element={<NotFoundPage />} />
    <Route path="/server-error" element={<ServerErrorPage />} />
    <Route path="/dashboard" element={<ProtectedRoute roles={['customer']}><CustomerDashboard /></ProtectedRoute>} />

    <Route path="/customer" element={<ProtectedRoute roles={['customer']} />}>
      <Route element={<CustomerLayout />}>
        <Route index element={<CustomerOverviewPage />} />
        <Route path="menu" element={<CustomerMenuPage />} />
        <Route path="cart" element={<CustomerCartPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="order-confirmation" element={<OrderConfirmationPage />} />
        <Route path="tracking" element={<CustomerTrackingPage />} />
        <Route path="orders" element={<CustomerOrderHistoryPage />} />
        <Route path="reservations" element={<MockWorkspacePage moduleKey="customerReservations" />} />
        <Route path="favorites" element={<MockWorkspacePage moduleKey="favorites" />} />
        <Route path="rewards" element={<RewardsPage />} />
        <Route path="reviews" element={<MockWorkspacePage moduleKey="reviews" />} />
        <Route path="profile" element={<CustomerProfilePage />} />
        <Route path="support" element={<MockWorkspacePage moduleKey="support" />} />
        <Route path="requests" element={<MockWorkspacePage moduleKey="serviceRequests" />} />
        <Route path="settings" element={<MockWorkspacePage moduleKey="customerSettings" />} />
      </Route>
    </Route>

    <Route path="/workspace" element={<ProtectedRoute roles={STAFF_ROLES} />}>
      <Route element={<RoleLayout />}>
        <Route index element={<WorkspaceOverview />} />
        <Route element={<ProtectedRoute roles={MANAGEMENT_ROLES} />}>
          <Route path="staff" element={<DemoAwarePage component={StaffPage} moduleKey="staff" />} />
          <Route path="menu" element={<DemoAwarePage component={MenuManagementPage} moduleKey="menuManagement" />} />
          <Route path="restaurant" element={<DemoAwarePage component={RestaurantPage} moduleKey="restaurantDetails" />} />
          <Route path="tables" element={<DemoAwarePage component={TablesPage} moduleKey="floorPlan" />} />
          <Route path="settings" element={<DemoAwarePage component={SettingsPage} moduleKey="configuration" />} />
          <Route path="reservations" element={<ManagerScreen moduleKey="reservations" />} />
          <Route path="floor-plan" element={<ManagerScreen moduleKey="floorPlan" />} />
          <Route path="inventory" element={<ManagerScreen moduleKey="inventory" />} />
          <Route path="ingredients" element={<ManagerScreen moduleKey="ingredients" />} />
          <Route path="suppliers" element={<ManagerScreen moduleKey="suppliers" />} />
          <Route path="purchase-orders" element={<ManagerScreen moduleKey="purchaseOrders" />} />
          <Route path="hygiene" element={<ManagerScreen moduleKey="hygiene" />} />
          <Route path="reports" element={<ManagerScreen moduleKey="reports" />} />
          <Route path="admin/roles" element={<ProtectedRoute roles={['administrator']}><AdminScreen moduleKey="roles" /></ProtectedRoute>} />
          <Route path="admin/permissions" element={<ProtectedRoute roles={['administrator']}><AdminScreen moduleKey="permissions" /></ProtectedRoute>} />
          <Route path="admin/audit" element={<ProtectedRoute roles={['administrator']}><AdminScreen moduleKey="audit" /></ProtectedRoute>} />
          <Route path="admin/configuration" element={<ProtectedRoute roles={['administrator']}><AdminScreen moduleKey="configuration" /></ProtectedRoute>} />
          <Route path="owners" element={<ProtectedRoute roles={['administrator']}><DemoAwarePage component={OwnerApplicationsPage} moduleKey="ownerApplications" /></ProtectedRoute>} />
          <Route path="administrators" element={<ProtectedRoute roles={['administrator']}><DemoAwarePage component={AdminAccountsPage} moduleKey="adminAccounts" /></ProtectedRoute>} />
        </Route>
        <Route element={<ProtectedRoute roles={['administrator', 'owner', 'manager', 'waiter', 'cashier']} />}>
          <Route path="service" element={<DemoAwarePage component={WaiterDashboard} moduleKey="service" />} />
          <Route path="waiter/tables" element={<WaiterScreen moduleKey="assignedTables" />} />
          <Route path="waiter/requests" element={<WaiterScreen moduleKey="customerRequests" />} />
          <Route path="waiter/bills" element={<WaiterScreen moduleKey="billRequests" />} />
          <Route path="walk-ins" element={<WaiterScreen moduleKey="walkIns" />} />
          <Route path="complaints" element={<WaiterScreen moduleKey="complaints" />} />
        </Route>
        <Route element={<ProtectedRoute roles={['administrator', 'owner', 'manager', 'chef']} />}>
          <Route path="kitchen" element={<DemoAwarePage component={KitchenDashboard} moduleKey="kitchenDisplay" />} />
          <Route path="kitchen/stations" element={<ChefScreen moduleKey="kitchenStations" />} />
          <Route path="kitchen/timers" element={<ChefScreen moduleKey="kitchenTimers" />} />
          <Route path="kitchen/allergens" element={<ChefScreen moduleKey="allergyWarnings" />} />
        </Route>
        <Route element={<ProtectedRoute roles={['administrator', 'owner', 'manager', 'cashier']} />}>
          <Route path="cashier/pos" element={<CashierScreen moduleKey="pos" />} />
          <Route path="cashier/manual-order" element={<CashierScreen moduleKey="manualOrders" />} />
          <Route path="cashier/table-selection" element={<CashierScreen moduleKey="tableSelection" />} />
          <Route path="cashier/billing" element={<CashierScreen moduleKey="billing" />} />
          <Route path="cashier/payments" element={<CashierScreen moduleKey="payments" />} />
          <Route path="cashier/refunds" element={<CashierScreen moduleKey="refunds" />} />
          <Route path="cashier/invoices" element={<CashierScreen moduleKey="invoices" />} />
        </Route>
      </Route>
    </Route>
    <Route path="*" element={<NotFoundPage />} />
  </Routes>;
}

export function RouterRoot() {
  return <BrowserRouter><AppRouter /></BrowserRouter>;
}
