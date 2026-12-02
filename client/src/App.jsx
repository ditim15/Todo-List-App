import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes as RouterRoutes, Route } from 'react-router-dom';
import * as Sentry from '@sentry/react';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import { ThemeProvider } from './theme/ThemeContext';
import Splash from './pages/Splash';
import Login from './pages/Login';
import Register from './pages/Register';
import CheckEmail from './pages/CheckEmail';
import VerifyEmail from './pages/VerifyEmail';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Account from './pages/Account';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Contact from './pages/Contact';
import { NudgeLoader } from './components/brand/NudgeLogo';

// Notes pulls in the rich-text editor, so it's loaded only when opened.
const Notes = lazy(() => import('./pages/Notes'));

// The route table, wrapped so Sentry names page loads and navigations by route.
const Routes = Sentry.withSentryReactRouterV7Routing(RouterRoutes);

// Top-level route table for the app.
function App() {
    return (
        // ThemeProvider is outermost so every page, including loading states, is themed.
        <ThemeProvider>
            {/* AuthProvider must wrap the router so every route (including ProtectedRoute) can read auth state. */}
            <AuthProvider>
                <BrowserRouter>
                    <Routes>
                        {/* Every page renders its own top bar with a theme toggle; Login, Register
                            and Not Found share theirs via components/auth/AuthLayout. */}
                        <Route path="/" element={<Splash />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        {/* Email verification: "check your inbox" after sign-up, and the emailed link's target. */}
                        <Route path="/check-email" element={<CheckEmail />} />
                        <Route path="/verify-email" element={<VerifyEmail />} />
                        {/* Password reset: request a link, then the emailed link's target. */}
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/reset-password" element={<ResetPassword />} />
                        <Route path="/privacy" element={<Privacy />} />
                        <Route path="/terms" element={<Terms />} />
                        <Route path="/contact" element={<Contact />} />
                        <Route path="/notes" element={
                            <ProtectedRoute>
                                <Suspense fallback={<NudgeLoader label="Opening notes" />}>
                                    <Notes />
                                </Suspense>
                            </ProtectedRoute>
                        }/>
                        <Route path="/account" element={
                            <ProtectedRoute>
                                <Account />
                            </ProtectedRoute>
                        }/>
                        {/* Catch-all for unmatched routes. */}
                        <Route path="*" element={<NotFound />} />
                        {/* Dashboard requires an authenticated session; ProtectedRoute redirects to /login otherwise. */}
                        <Route path="/dashboard" element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        }/>
                    </Routes>
                </BrowserRouter>
            </AuthProvider>
        </ThemeProvider>
    );
}

export default App;
