import { FoodLoopProvider, useFoodLoop } from './context/FoodLoopContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './components/HomePage';
import { ExploreFoodPage } from './components/ExploreFoodPage';
import { DonateFoodForm } from './components/DonateFoodForm';
import { LiveMapPage } from './components/LiveMapPage';
import { DashboardsPage } from './components/DashboardsPage';
import { TrackerPage } from './components/TrackerPage';
import { CommunityFridgesPage } from './components/CommunityFridgesPage';
import { AnimalSheltersPage, EventsPage } from './components/EventsAndAnimalPage';
import { PassportPage, WhatsAppBotPage } from './components/ImpactPassportAndBotPage';

function AppShell() {
  const { route } = useFoodLoop();

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9EF] text-[#202A25]">
      <Navbar />
      <main className="flex-1">
        {route === 'home' && <HomePage />}
        {route === 'explore' && <ExploreFoodPage />}
        {route === 'donate' && <DonateFoodForm standalone />}
        {route === 'map' && <LiveMapPage />}
        {route === 'dashboards' && <DashboardsPage />}
        {route === 'tracker' && <TrackerPage />}
        {route === 'fridges' && <CommunityFridgesPage />}
        {route === 'events' && <EventsPage />}
        {route === 'animals' && <AnimalSheltersPage />}
        {route === 'passport' && <PassportPage />}
        {route === 'whatsapp' && <WhatsAppBotPage />}
      </main>
      <Footer />
      <AuthModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FoodLoopProvider>
        <AppShell />
      </FoodLoopProvider>
    </ErrorBoundary>
  );
}
