import React, { useState } from 'react';
import { SleepProvider, useSleep } from './context/SleepContext';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import type { NavTab } from './components/BottomNav';
import { TrackerView } from './views/TrackerView';
import { CalendarView } from './views/CalendarView';
import { AnalyticsView } from './views/AnalyticsView';
import { GoogleSheetsView } from './views/GoogleSheetsView';
import { WakeUpModal } from './components/WakeUpModal';
import { ManualEntryModal } from './components/ManualEntryModal';
import { SessionDetailModal } from './components/SessionDetailModal';
import { SettingsModal } from './components/SettingsModal';
import type { SleepSession } from './types/sleep';

const AppContent: React.FC = () => {
  const { activeSleep } = useSleep();
  const [currentTab, setCurrentTab] = useState<NavTab>('track');

  // Modals state
  const [isWakeModalOpen, setIsWakeModalOpen] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualInitialDate, setManualInitialDate] = useState<string | undefined>(undefined);
  const [selectedSession, setSelectedSession] = useState<SleepSession | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleOpenManualForDate = (dateStr: string) => {
    setManualInitialDate(dateStr);
    setIsManualModalOpen(true);
  };

  return (
    <div className="app-container">
      {/* Subtle Starry Night Particle Overlay */}
      <div className="starfield" aria-hidden="true"></div>

      {/* Top Header */}
      <Header
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenSheets={() => setCurrentTab('sheets')}
      />

      {/* Primary Tab View Area */}
      <main className="main-content-scroll">
        {currentTab === 'track' && (
          <TrackerView
            onOpenWakeModal={() => setIsWakeModalOpen(true)}
            onOpenManualEntry={() => {
              setManualInitialDate(undefined);
              setIsManualModalOpen(true);
            }}
            onSelectSession={session => setSelectedSession(session)}
            onSwitchTab={tab => setCurrentTab(tab)}
          />
        )}

        {currentTab === 'calendar' && (
          <CalendarView
            onSelectSession={session => setSelectedSession(session)}
            onOpenManualEntryForDate={handleOpenManualForDate}
          />
        )}

        {currentTab === 'analytics' && <AnalyticsView />}

        {currentTab === 'sheets' && <GoogleSheetsView />}
      </main>

      {/* Bottom Floating Navigation (Mobile Native UI) */}
      <BottomNav
        currentTab={currentTab}
        onSelectTab={tab => setCurrentTab(tab)}
      />

      {/* Wake Up Rating & Summary Modal */}
      {isWakeModalOpen && activeSleep.startTime && (
        <WakeUpModal
          isOpen={isWakeModalOpen}
          onClose={() => setIsWakeModalOpen(false)}
          startTime={activeSleep.startTime}
        />
      )}

      {/* Manual Sleep Session Entry Modal */}
      {isManualModalOpen && (
        <ManualEntryModal
          isOpen={isManualModalOpen}
          onClose={() => {
            setIsManualModalOpen(false);
            setManualInitialDate(undefined);
          }}
          initialDate={manualInitialDate}
        />
      )}

      {/* Session Details / Edit / Delete Modal */}
      {selectedSession && (
        <SessionDetailModal
          session={selectedSession}
          onClose={() => setSelectedSession(null)}
        />
      )}

      {/* App Settings, Sync & Free Hosting Modal */}
      {isSettingsOpen && (
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      <style>{`
        .main-content-scroll {
          flex: 1;
          display: flex;
          flex-direction: column;
          position: relative;
          z-index: 1;
        }
      `}</style>
    </div>
  );
};

export function App() {
  return (
    <SleepProvider>
      <AppContent />
    </SleepProvider>
  );
}

export default App;
