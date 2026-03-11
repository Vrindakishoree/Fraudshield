import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ClientDashboard from "./pages/client/ClientDashboard";
import SubmitInvoice from "./pages/client/SubmitInvoice";
import ReviewerDashboard from "./pages/reviewer/ReviewerDashboard";
import CaseDetail from "./pages/reviewer/CaseDetail";
import AdminDashboard from "./pages/admin/AdminDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function RoleRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  switch (user.role) {
    case 'client_user': return <Navigate to="/dashboard" replace />;
    case 'reviewer': return <Navigate to="/reviewer" replace />;
    case 'admin': return <Navigate to="/admin" replace />;
    default: return <Navigate to="/login" replace />;
  }
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<RoleRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            {/* Client routes */}
            <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['client_user']}><ClientDashboard /></ProtectedRoute>} />
            <Route path="/dashboard/submit" element={<ProtectedRoute allowedRoles={['client_user']}><SubmitInvoice /></ProtectedRoute>} />

            {/* Reviewer routes */}
            <Route path="/reviewer" element={<ProtectedRoute allowedRoles={['reviewer', 'admin']}><ReviewerDashboard /></ProtectedRoute>} />
            <Route path="/reviewer/case/:id" element={<ProtectedRoute allowedRoles={['reviewer', 'admin']}><CaseDetail /></ProtectedRoute>} />

            {/* Admin routes */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
