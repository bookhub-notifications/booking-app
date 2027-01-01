import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { lazy, Suspense } from "react";
// ADMIN
const AdminDashboard = lazy(
  () => import("./pages/admin/AdminDashboard")
);
import ProvidersPending from "./pages/admin/ProvidersPending";
import ServicesPending from "./pages/admin/ServicesPending";
import AdminReservations from "./pages/admin/AdminReservations";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminForgotPassword from "./pages/admin/AdminForgotPassword";
import AdminResetPassword from "./pages/admin/AdminResetPassword";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminCoupons from "./pages/admin/AdminCoupons";
import AdminCouponStats from "./pages/admin/AdminCouponStats";
import AdminCouponCampaigns from "./pages/admin/AdminCouponCampaigns";
const AdminProviderAnalytics = lazy(
  () => import("./pages/admin/AdminProviderAnalytics")
);
const AdminCustomerAnalytics = lazy(
  () => import("./pages/admin/AdminCustomerAnalytics")
);
const AdminBusinessIntelligence = lazy(
  () => import("./pages/admin/AdminBusinessIntelligence")
);
const AdminExecutiveDashboard = lazy(
  () => import("./pages/admin/AdminExecutiveDashboard")
);

const AdminServiceAnalytics = lazy(
  () => import("./pages/admin/AdminServiceAnalytics")
);
const AdminGrowthAnalytics = lazy(
  () => import("./pages/admin/AdminGrowthAnalytics")
);

// PROVIDER
const ProviderDashboard = lazy(
  () => import("./pages/provider/ProviderDashboard")
);
import ProviderSetup from "./pages/provider/ProviderSetup";
import UploadDocument from "./pages/provider/UploadDocument";
import CreateListing from "./pages/provider/CreateListing";
const CreateSlot = lazy(
  () => import("./pages/provider/CreateSlot")
);
import ProviderBookings from "./pages/provider/ProviderBookings";
import MyServices from "./pages/provider/MyServices";
// CUSTOMER
import CustomerDashboard from "./pages/customer/CustomerDashboard";
import Services from "./pages/customer/Services";
import Bookings from "./pages/customer/Bookings";
import PaymentSuccess from "./pages/customer/PaymentSuccess";
import TopProviders from "./pages/customer/TopProviders";
// AUTH
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ResetPassword from "./pages/auth/ResetPassword";
import ForgotPassword from "./pages/auth/ForgotPassword";
import LandingPage from "./pages/LandingPage";
import PublicServices from "./pages/PublicServices";
import ServiceDetails from "./pages/ServiceDetails";
import ProviderProfile from "./pages/ProviderProfile";
import Favorites from "./pages/Favorites";
const Messages = lazy(
  () => import("./pages/Messages")
);
import Inbox from "./pages/Inbox";
function ProtectedRoute({
  children,
  role,
}) {
  const userRole =
    localStorage.getItem("role");

  if (!userRole) {
    return <Navigate to="/login" />;
  }

  if (
    role &&
    userRole !== role
  ) {
    return <Navigate to="/login" />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
<Route
  path="/"
  element={<LandingPage />}
/>
      <Route
  path="/services"
  element={<PublicServices />}
/> 
        <Route
    path="/service/:id"
    element={<ServiceDetails />}
  />
        <Route
  path="/provider/:id"
  element={<ProviderProfile />}
/>
        <Route
  path="/favorites"
  element={
    <ProtectedRoute role="customer">
      <Favorites />
    </ProtectedRoute>
  }
/>
    <Route
  path="/messages"
  element={
    <ProtectedRoute>
      <Inbox />
    </ProtectedRoute>
  }
/>  
      <Route
  path="/messages/:userId"
  element={
    <ProtectedRoute>
      <Suspense fallback={<p>Caricamento messaggi...</p>}>
        <Messages />
      </Suspense>
    </ProtectedRoute>
  }
/>
        {/* AUTH */}
        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />
<Route
  path="/forgot-password"
  element={<ForgotPassword />}
/>
<Route
  path="/reset-password"
  element={<ResetPassword />}
/>
<Route
  path="/admin/login"
  element={<AdminLogin />}
/>
   <Route
  path="/admin/forgot-password"
  element={<AdminForgotPassword />}
/>

<Route
  path="/admin/reset-password"
  element={<AdminResetPassword />}
  />
  {/* ADMIN */}
    <Route
  path="/admin"
  element={
    <ProtectedRoute role="admin">
      <Suspense fallback={<p>Caricamento Admin Dashboard...</p>}>
        <AdminDashboard />
      </Suspense>
    </ProtectedRoute>
  }
/>
        <Route
          path="/admin/providers"
          element={
            <ProtectedRoute role="admin">
              <ProvidersPending />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/services"
          element={
            <ProtectedRoute role="admin">
              <ServicesPending />
            </ProtectedRoute>
          }
        />
        <Route
  path="/admin/reservations"
  element={
    <ProtectedRoute role="admin">
      <AdminReservations />
    </ProtectedRoute>
  }
/>
        <Route
  path="/admin/users"
  element={
    <ProtectedRoute role="admin">
      <AdminUsers />
    </ProtectedRoute>
  }
/>
  <Route
  path="/admin/reviews"
  element={
    <ProtectedRoute role="admin">
      <AdminReviews />
    </ProtectedRoute>
  }
/>      
       <Route
  path="/admin/coupons"
  element={
    <ProtectedRoute role="admin">
      <AdminCoupons />
    </ProtectedRoute>
  }
/>
       <Route
  path="/admin/coupon-stats"
  element={<AdminCouponStats />}
/>
        {/* PROVIDER */}
<Route
  path="/admin/coupon-campaigns"
  element={
    <ProtectedRoute role="admin">
      <AdminCouponCampaigns />
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/provider-analytics"
  element={
    <ProtectedRoute role="admin">
      <Suspense fallback={<p>Caricamento Provider Analytics...</p>}>
        <AdminProviderAnalytics />
      </Suspense>
    </ProtectedRoute>
  }
/>

<Route
  path="/admin/customer-analytics"
  element={
    <ProtectedRoute role="admin">
      <Suspense fallback={<p>Caricamento Customer Analytics...</p>}>
        <AdminCustomerAnalytics />
      </Suspense>
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/business-intelligence"
  element={
    <ProtectedRoute role="admin">
      <Suspense
        fallback={
          <p>Caricamento Business Intelligence...</p>
        }
      >
        <AdminBusinessIntelligence />
      </Suspense>
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/executive-dashboard"
  element={
    <ProtectedRoute role="admin">
      <Suspense
        fallback={
          <p>Caricamento Executive Dashboard...</p>
        }
      >
        <AdminExecutiveDashboard />
      </Suspense>
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/service-analytics"
  element={
    <ProtectedRoute role="admin">
      <Suspense fallback={<p>Caricamento Services Analytics...</p>}>
        <AdminServiceAnalytics />
      </Suspense>
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/growth-analytics"
  element={
    <ProtectedRoute role="admin">
      <Suspense fallback={<p>Caricamento Growth Analytics...</p>}>
        <AdminGrowthAnalytics />
      </Suspense>
    </ProtectedRoute>
  }
/>
<Route
  path="/provider"
  element={
    <ProtectedRoute role="provider">
      <Suspense fallback={<p>Caricamento Provider Dashboard...</p>}>
        <ProviderDashboard />
      </Suspense>
    </ProtectedRoute>
  }
/>

<Route
  path="/provider/setup"
  element={
    <ProtectedRoute role="provider">
      <ProviderSetup />
    </ProtectedRoute>
  }
/>

<Route
  path="/provider/upload-document"
  element={
    <ProtectedRoute role="provider">
      <UploadDocument />
    </ProtectedRoute>
  }
/>

<Route
  path="/provider/create-listing"
  element={
    <ProtectedRoute role="provider">
      <CreateListing />
    </ProtectedRoute>
  }
/>

<Route
  path="/provider/create-slot"
  element={
    <ProtectedRoute role="provider">
      <Suspense fallback={<p>Caricamento calendario...</p>}>
        <CreateSlot />
      </Suspense>
    </ProtectedRoute>
  }
/>

<Route
  path="/provider/bookings"
  element={
    <ProtectedRoute role="provider">
      <ProviderBookings />
    </ProtectedRoute>
  }
/>
      <Route
  path="/provider/services"
  element={
    <ProtectedRoute role="provider">
      <MyServices />
    </ProtectedRoute>
  }
/>  
        {/* CUSTOMER */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute role="customer">
              <CustomerDashboard />
            </ProtectedRoute>
          }
        />
<Route
  path="/top-providers"
  element={
    <ProtectedRoute role="customer">
      <TopProviders />
    </ProtectedRoute>
  }
/>
        <Route
          path="/customer/services"
          element={
            <ProtectedRoute role="customer">
              <Services />
            </ProtectedRoute>
          }
        />

       
       <Route
  path="/customer/bookings"
  element={
    <ProtectedRoute role="customer">
      <Bookings />
    </ProtectedRoute>
  }
/>

<Route
  path="/payment-success"
  element={<PaymentSuccess />}
/>

{/* DEFAULT */}
<Route
  path="*"
  element={
    <Navigate to="/" />
  }
/>

      </Routes>
    </BrowserRouter>
  );
}