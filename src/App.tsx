import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { OrderEnquiryProvider } from '@/context/OrderEnquiryContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { CorporateNav } from '@/components/corporate/CorporateNav';
import { CorporateFooter } from '@/components/corporate/CorporateFooter';
import { AIChat } from '@/components/shared/AIChat';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';

// Eagerly load the landing page for instant first paint
import HomePage from '@/pages/HomePage';

// Lazy-loaded corporate pages
const AboutPage = lazy(() => import('@/views/AboutPage').then((m) => ({ default: m.AboutPage })));
const DivisionsPage = lazy(() => import('@/views/DivisionsPage').then((m) => ({ default: m.DivisionsPage })));
const MediaPage = lazy(() => import('@/pages/MediaPage'));
const ContactPage = lazy(() => import('@/views/ContactPage').then((m) => ({ default: m.ContactPage })));
const BrandingHome = lazy(() => import('@/views/branding/BrandingHome').then((m) => ({ default: m.BrandingHome })));

// Lazy-loaded Garment division pages
const GarmentHomePage = lazy(() => import('@/pages/garment/GarmentHomePage'));
const GarmentShopPage = lazy(() => import('@/pages/garment/GarmentShopPage'));
const GarmentProductDetailPage = lazy(() => import('@/pages/garment/GarmentProductDetailPage'));
const GarmentWholesale = lazy(() => import('@/views/garment/GarmentWholesale').then((m) => ({ default: m.GarmentWholesale })));
const GarmentLookbook = lazy(() => import('@/views/garment/GarmentLookbook').then((m) => ({ default: m.GarmentLookbook })));
const GarmentCart = lazy(() => import('@/views/garment/GarmentCart').then((m) => ({ default: m.GarmentCart })));

// Lazy-loaded Digital division pages
const DigitalHomePage = lazy(() => import('@/pages/digital/DigitalHomePage'));
const DigitalPortfolioPage = lazy(() => import('@/pages/digital/DigitalPortfolioPage'));
const DigitalCaseStudyDetailPage = lazy(() => import('@/pages/digital/DigitalCaseStudyDetailPage'));
const DigitalPackages = lazy(() => import('@/views/digital/DigitalPackages').then((m) => ({ default: m.DigitalPackages })));
const DigitalServices = lazy(() => import('@/views/digital/DigitalServices').then((m) => ({ default: m.DigitalServices })));

// Lazy-loaded Consulting & Training division pages
const ConsultingHomePage = lazy(() => import('@/pages/consulting/ConsultingHomePage'));
const ConsultingBookPage = lazy(() => import('@/pages/consulting/ConsultingBookPage'));
const ConsultingResourcesPage = lazy(() => import('@/pages/consulting/ConsultingResourcesPage'));
const ConsultingResourceDetailPage = lazy(() => import('@/pages/consulting/ConsultingResourceDetailPage'));
const ConsultingInsights = lazy(() => import('@/views/consulting/ConsultingInsights').then((m) => ({ default: m.ConsultingInsights })));

// Lazy-loaded Auth, Account, Orders, Enquiries & Payments
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const SignupPage = lazy(() => import('@/pages/auth/SignupPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('@/pages/auth/VerifyEmailPage'));
const AccountPage = lazy(() => import('@/pages/AccountPage'));
const OrderNewPage = lazy(() => import('@/pages/OrderNewPage'));
const EnquireNewPage = lazy(() => import('@/pages/EnquireNewPage'));
const PaymentInstructionsPage = lazy(() => import('@/pages/PaymentInstructionsPage'));

// Lazy-loaded Admin Portal
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'));
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'));
const AdminAcceptInvitePage = lazy(() => import('@/pages/admin/AdminAcceptInvitePage'));
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const AdminOrdersPage = lazy(() => import('@/pages/admin/AdminOrdersPage'));
const AdminEnquiriesPage = lazy(() => import('@/pages/admin/AdminEnquiriesPage'));
const AdminPaymentsPage = lazy(() => import('@/pages/admin/AdminPaymentsPage'));
const AdminContentPage = lazy(() => import('@/pages/admin/AdminContentPage'));
const AdminAccountsPage = lazy(() => import('@/pages/admin/AdminAccountsPage'));
const AdminStaffPage = lazy(() => import('@/pages/admin/AdminStaffPage'));

// 404
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Origin & Everlasting Trading PLC | Multidisciplinary Ethiopian Enterprise',
  '/about': 'About Us | Origin & Everlasting Trading PLC',
  '/divisions': 'Our Divisions | Origin & Everlasting Trading PLC',
  '/media': 'Media Library | Origin & Everlasting Trading PLC',
  '/contact': 'Contact Us | Origin & Everlasting Trading PLC',
  '/branding': 'Branding & Promotion | Origin & Everlasting PLC',
  '/garment': 'B-VIBE Garment | Origin & Everlasting Trading PLC',
  '/garment/shop': 'Shop B-VIBE Garment | Origin & Everlasting Trading PLC',
  '/garment/wholesale': 'B2B Wholesale | B-VIBE Garment',
  '/garment/lookbook': 'Lookbook | B-VIBE Garment',
  '/garment/cart': 'Shopping Cart | B-VIBE Garment',
  '/digital': 'Tx Digital Agency | Origin & Everlasting Trading PLC',
  '/digital/portfolio': 'Portfolio | Tx Digital Agency',
  '/digital/packages': 'Packages | Tx Digital Agency',
  '/digital/services': 'Services | Tx Digital Agency',
  '/consulting': 'Strategic Consulting & Training | Origin & Everlasting Trading PLC',
  '/consulting/book': 'Book a Session | Strategic Consulting',
  '/consulting/resources': 'Resources | Strategic Consulting',
  '/consulting/insights': 'Insights | Strategic Consulting',
  '/login': 'Sign In | Origin & Everlasting Trading PLC',
  '/signup': 'Create Account | Origin & Everlasting Trading PLC',
  '/forgot-password': 'Reset Password | Origin & Everlasting Trading PLC',
  '/auth/reset-password': 'Set New Password | Origin & Everlasting Trading PLC',
  '/auth/verify-email': 'Verify Email | Origin & Everlasting Trading PLC',
  '/account': 'My Account | Origin & Everlasting Trading PLC',
  '/order/new': 'New Order | Origin & Everlasting Trading PLC',
  '/enquire/new': 'New Enquiry | Origin & Everlasting Trading PLC',
  '/admin/login': 'Admin Sign In | Origin & Everlasting Trading PLC',
  '/admin': 'Admin Dashboard | Origin & Everlasting Trading PLC',
};

function RouteEffects() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const title =
      ROUTE_TITLES[pathname] ||
      (pathname.startsWith('/admin')
        ? 'Admin Portal | Origin & Everlasting Trading PLC'
        : pathname.startsWith('/garment/shop/')
          ? 'Product Details | B-VIBE Garment'
          : pathname.startsWith('/digital/portfolio/')
            ? 'Case Study | Tx Digital Agency'
            : pathname.startsWith('/consulting/resources/')
              ? 'Resource | Strategic Consulting'
              : pathname.startsWith('/payment/instructions/')
                ? 'Payment Instructions | Origin & Everlasting Trading PLC'
                : 'Origin & Everlasting Trading PLC');
    document.title = title;
  }, [pathname]);

  return null;
}

function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-[#080A0F] text-[#C8961E]">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin" />
        <span className="text-xs uppercase tracking-[0.2em] text-[#8A9AAF]">Loading…</span>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OrderEnquiryProvider>
          <ThemeProvider>
            <CartProvider>
              <RouteEffects />
              <CorporateNav />
              <div className="flex-1">
                <ErrorBoundary>
                  <Suspense fallback={<PageFallback />}>
                    <Routes>
                      {/* Corporate */}
                      <Route path="/" element={<HomePage />} />
                      <Route path="/about" element={<AboutPage />} />
                      <Route path="/divisions" element={<DivisionsPage />} />
                      <Route path="/media" element={<MediaPage />} />
                      <Route path="/contact" element={<ContactPage />} />
                      <Route path="/branding" element={<BrandingHome />} />
                      <Route path="/training" element={<Navigate to="/consulting" replace />} />

                      {/* B-VIBE Garment */}
                      <Route path="/garment" element={<GarmentHomePage />} />
                      <Route path="/garment/shop" element={<GarmentShopPage />} />
                      <Route path="/garment/shop/:slug" element={<GarmentProductDetailPage />} />
                      <Route path="/garment/wholesale" element={<GarmentWholesale />} />
                      <Route path="/garment/lookbook" element={<GarmentLookbook />} />
                      <Route path="/garment/cart" element={<GarmentCart />} />

                      {/* Tx Digital Agency */}
                      <Route path="/digital" element={<DigitalHomePage />} />
                      <Route path="/digital/portfolio" element={<DigitalPortfolioPage />} />
                      <Route path="/digital/portfolio/:slug" element={<DigitalCaseStudyDetailPage />} />
                      <Route path="/digital/packages" element={<DigitalPackages />} />
                      <Route path="/digital/services" element={<DigitalServices />} />

                      {/* Strategic Consulting & Training */}
                      <Route path="/consulting" element={<ConsultingHomePage />} />
                      <Route path="/consulting/book" element={<ConsultingBookPage />} />
                      <Route path="/consulting/resources" element={<ConsultingResourcesPage />} />
                      <Route path="/consulting/resources/:slug" element={<ConsultingResourceDetailPage />} />
                      <Route path="/consulting/insights" element={<ConsultingInsights />} />

                      {/* Auth & Account */}
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/signup" element={<SignupPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                      <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
                      <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
                      <Route path="/account" element={<AccountPage />} />
                      <Route path="/order/new" element={<OrderNewPage />} />
                      <Route path="/enquire/new" element={<EnquireNewPage />} />
                      <Route path="/payment/instructions/:id" element={<PaymentInstructionsPage />} />

                      {/* Admin Portal */}
                      <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminDashboardPage />} />
                        <Route path="login" element={<AdminLoginPage />} />
                        <Route path="accept-invite" element={<AdminAcceptInvitePage />} />
                        <Route path="orders" element={<AdminOrdersPage />} />
                        <Route path="enquiries" element={<AdminEnquiriesPage />} />
                        <Route path="enquiries/:id" element={<AdminEnquiriesPage />} />
                        <Route path="payments" element={<AdminPaymentsPage />} />
                        <Route path="content" element={<AdminContentPage />} />
                        <Route path="accounts" element={<AdminAccountsPage />} />
                        <Route path="staff" element={<AdminStaffPage />} />
                      </Route>

                      {/* 404 */}
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </Suspense>
                </ErrorBoundary>
              </div>
              <CorporateFooter />
              <AIChat />
            </CartProvider>
          </ThemeProvider>
        </OrderEnquiryProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
