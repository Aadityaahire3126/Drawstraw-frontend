
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";

import MainLayout from "./components/layout/MainLayout";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import Pods from "./pages/Pods";
import Brands from "./pages/Brands";
import Processes from "./pages/Processes";
import Assignments from "./pages/Assignments";
import WorkingRules from "./pages/WorkingRules";
import Leaves from "./pages/Leaves";
import Holidays from "./pages/Holidays";
import Rosters from "./pages/Rosters";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/employees" element={<Employees />} />
              <Route path="/pods" element={<Pods />} />
              <Route path="/brands" element={<Brands />} />
              <Route path="/processes" element={<Processes />} />
              <Route path="/assignments" element={<Assignments />} />
              <Route path="/working-rules" element={<WorkingRules />} />
              <Route path="/leaves" element={<Leaves />} />
              <Route path="/holidays" element={<Holidays />} />
              <Route path="/rosters" element={<Rosters />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
