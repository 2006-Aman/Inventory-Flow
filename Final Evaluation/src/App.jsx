import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ComingSoonPage from './pages/ComingSoonPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Operations Dashboard" owner="Person 2" sourceFile="dashboard.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/inventory"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Inventory" owner="Person 1" sourceFile="inventory.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/add-product"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Add Product" owner="Person 1" sourceFile="add-product.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sales"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Sales Entry" owner="Person 2" sourceFile="sales.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sales-history"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Sales History" owner="Person 2" sourceFile="sales-history.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/invoices"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Invoices" owner="Person 2" sourceFile="invoices.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reorder"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Reorder Alerts" owner="Person 2" sourceFile="reorder.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/forecast"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Demand Forecast" owner="Person 2" sourceFile="forecast.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Analytics" owner="Person 2" sourceFile="analytics.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Reports" owner="Person 2" sourceFile="reports.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="User Profile" owner="Person 1" sourceFile="profile.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Settings" owner="Person 1" sourceFile="settings.html" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/help"
            element={
              <ProtectedRoute>
                <ComingSoonPage title="Help & Support" owner="Person 1" sourceFile="help.html" />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
