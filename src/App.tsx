import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/home/HomePage';
import { KitPage } from './pages/kit/KitPage';
import {
  StorageLandingPage,
  DrivesOverviewPage,
  DriveDetailPage,
  StorageBreakdownPage,
  AnalyzerPage,
  CleanupLandingPage,
  JunkPage,
  JunkDetailPage,
  DuplicatesPage,
  DuplicateDetailPage,
  LargeOrOldFilesPage,
  DevCachesPage,
  RecycleBinPage,
  ForecastPage,
} from './pages/storage/StoragePages';
import { LeftoversPage } from './pages/storage/LeftoversPage';
import {
  FilesLandingPage,
  ExplorerPage,
  FileSearchPage,
  CollectionsPage,
  ArrangeLandingPage,
  ArrangeRulesPage,
  ArrangeRuleEditorPage,
  ArrangePreviewPage,
  ArrangeHistoryPage,
  TransfersPage,
} from './pages/files/FilesPages';
import { DownloadsPage } from './pages/files/DownloadsPage';
import {
  PerformanceLandingPage,
  ProcessesPage,
  ProcessDetailPage,
  PerfOverviewPage,
  AppHistoryPage,
  ScreenTimePage,
  StartupPage,
  UsersPage,
  DetailsPage,
  ServicesPage,
  ServiceDetailPage,
} from './pages/performance/PerformancePages';
import {
  AppsLandingPage,
  AppsInstalledPage,
  AppDetailPage,
  UpdateManagerPage,
  DebloatPage,
} from './pages/apps/AppsPages';
import {
  NetworkLandingPage,
  NetworkUsagePage,
  BackgroundDataPage,
  ConnectionsPage,
  FirewallPage,
  DataBundlePage,
  TelemetryPage,
  UptimePage,
} from './pages/network/NetworkPages';
import {
  SystemLandingPage,
  SystemOverviewPage,
  FirmwarePage,
  CpuInfoPage,
  MemoryInfoPage,
  MemorySlotDetailPage,
  StorageHealthPage,
  BatteryHealthPage,
  DisplayInfoPage,
  HardwareLogPage,
  UpgradeAdvisorPage,
  Windows11Page,
} from './pages/system/SystemPages';
import { TemperaturePage } from './pages/system/TemperaturePage';
import {
  SecurityLandingPage,
  StartupAuditPage,
  PermissionsPage,
  UsbPage,
  VaultPage,
} from './pages/security/SecurityPages';
import { FileIntegrityPage } from './pages/security/FileIntegrityPage';
import {
  AutomationLandingPage,
  AutomationRulesPage,
  MaintenancePage,
  ProfilesPage,
  AlertsConfigPage,
  ReportsLandingPage,
  ActionLogPage,
  ExportPage,
} from './pages/automation/AutomationReportsPages';
import {
  SettingsLandingPage,
  SettingsGeneralPage,
  SettingsAppearancePage,
  SettingsSafetyPage,
  SettingsExclusionsPage,
  SettingsNotificationsPage,
  SettingsElevationPage,
  SettingsAboutPage,
} from './pages/settings/SettingsPages';
import { PersonalizationPage } from './pages/settings/personalization-ui/PersonalizationPage';
import { DiagnosticsPage } from './pages/settings/DiagnosticsPage';
import { WidgetsPage } from './pages/widgets/WidgetsPage';
import { StandaloneWidgetPage } from './pages/widgets/StandaloneWidgetPage';

const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
const Router = isFileProtocol ? HashRouter : BrowserRouter;

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/widget/:id" element={<StandaloneWidgetPage />} />
        <Route
          path="*"
          element={
            <AppShell>
              <Routes>
                <Route path="/" element={<HomePage />} />
          <Route path="/__kit" element={<KitPage />} />

          {/* Storage */}
          <Route path="/storage" element={<StorageLandingPage />} />
          <Route path="/storage/drives" element={<DrivesOverviewPage />} />
          <Route path="/storage/drives/:driveId" element={<DriveDetailPage />} />
          <Route path="/storage/breakdown" element={<StorageBreakdownPage />} />
          <Route path="/storage/analyzer" element={<AnalyzerPage />} />
          <Route path="/storage/cleanup" element={<CleanupLandingPage />} />
          <Route path="/storage/cleanup/junk" element={<JunkPage />} />
          <Route path="/storage/cleanup/junk/:ruleId" element={<JunkDetailPage />} />
          <Route path="/storage/cleanup/duplicates" element={<DuplicatesPage />} />
          <Route path="/storage/cleanup/duplicates/:groupId" element={<DuplicateDetailPage />} />
          <Route path="/storage/cleanup/large" element={<LargeOrOldFilesPage mode="large" />} />
          <Route path="/storage/cleanup/old" element={<LargeOrOldFilesPage mode="old" />} />
          <Route path="/storage/cleanup/dev" element={<DevCachesPage />} />
          <Route path="/storage/cleanup/recycle" element={<RecycleBinPage />} />
          <Route path="/storage/leftovers" element={<LeftoversPage />} />
          <Route path="/storage/forecast" element={<ForecastPage />} />

          {/* Files */}
          <Route path="/files" element={<FilesLandingPage />} />
          <Route path="/files/explorer" element={<ExplorerPage />} />
          <Route path="/files/search" element={<FileSearchPage />} />
          <Route path="/files/collections" element={<CollectionsPage />} />
          <Route path="/files/arrange" element={<ArrangeLandingPage />} />
          <Route path="/files/arrange/rules" element={<ArrangeRulesPage />} />
          <Route path="/files/arrange/rules/:ruleId" element={<ArrangeRuleEditorPage />} />
          <Route path="/files/arrange/preview" element={<ArrangePreviewPage />} />
          <Route path="/files/arrange/history" element={<ArrangeHistoryPage />} />
          <Route path="/files/transfers" element={<TransfersPage />} />
          <Route path="/files/downloads" element={<DownloadsPage />} />

          {/* Performance */}
          <Route path="/performance" element={<PerformanceLandingPage />} />
          <Route path="/performance/processes" element={<ProcessesPage />} />
          <Route path="/performance/processes/:pid" element={<ProcessDetailPage />} />
          <Route path="/performance/overview" element={<PerfOverviewPage focus="cpu" />} />
          <Route path="/performance/overview/cpu" element={<PerfOverviewPage focus="cpu" />} />
          <Route path="/performance/overview/memory" element={<PerfOverviewPage focus="memory" />} />
          <Route path="/performance/overview/disk/:diskId" element={<PerfOverviewPage focus="disk" />} />
          <Route path="/performance/overview/gpu" element={<PerfOverviewPage focus="gpu" />} />
          <Route path="/performance/overview/network" element={<PerfOverviewPage focus="network" />} />
          <Route path="/performance/overview/network/wifi" element={<PerfOverviewPage focus="network" />} />
          <Route path="/performance/overview/network/ethernet" element={<PerfOverviewPage focus="network" />} />
          <Route path="/performance/overview/battery" element={<PerfOverviewPage focus="battery" />} />
          <Route path="/performance/history" element={<AppHistoryPage />} />
          <Route path="/performance/screen-time" element={<ScreenTimePage />} />
          <Route path="/performance/startup" element={<StartupPage />} />
          <Route path="/performance/users" element={<UsersPage />} />
          <Route path="/performance/details" element={<DetailsPage />} />
          <Route path="/performance/services" element={<ServicesPage />} />
          <Route path="/performance/services/:name" element={<ServiceDetailPage />} />

          {/* Apps */}
          <Route path="/apps" element={<AppsLandingPage />} />
          <Route path="/apps/installed" element={<AppsInstalledPage />} />
          <Route path="/apps/installed/:appId" element={<AppDetailPage />} />
          <Route path="/apps/updates" element={<UpdateManagerPage />} />
          <Route path="/apps/debloat" element={<DebloatPage />} />

          {/* Network */}
          <Route path="/network" element={<NetworkLandingPage />} />
          <Route path="/network/usage" element={<NetworkUsagePage />} />
          <Route path="/network/background" element={<BackgroundDataPage />} />
          <Route path="/network/connections" element={<ConnectionsPage />} />
          <Route path="/network/firewall" element={<FirewallPage />} />
          <Route path="/network/bundle" element={<DataBundlePage />} />
          <Route path="/network/telemetry" element={<TelemetryPage />} />
          <Route path="/network/uptime" element={<UptimePage />} />

          {/* System */}
          <Route path="/system" element={<SystemLandingPage />} />
          <Route path="/system/overview" element={<SystemOverviewPage />} />
          <Route path="/system/firmware" element={<FirmwarePage />} />
          <Route path="/system/cpu" element={<CpuInfoPage />} />
          <Route path="/system/memory" element={<MemoryInfoPage />} />
          <Route path="/system/memory/:slotId" element={<MemorySlotDetailPage />} />
          <Route path="/system/storage" element={<StorageHealthPage />} />
          <Route path="/system/battery" element={<BatteryHealthPage />} />
          <Route path="/system/display" element={<DisplayInfoPage />} />
          <Route path="/system/temperature" element={<TemperaturePage />} />
          <Route path="/system/hardware-log" element={<HardwareLogPage />} />
          <Route path="/system/upgrade" element={<UpgradeAdvisorPage />} />
          <Route path="/system/windows11" element={<Windows11Page />} />

          {/* Security */}
          <Route path="/security" element={<SecurityLandingPage />} />
          <Route path="/security/startup-audit" element={<StartupAuditPage />} />
          <Route path="/security/permissions" element={<PermissionsPage />} />
          <Route path="/security/usb" element={<UsbPage />} />
          <Route path="/security/vault" element={<VaultPage />} />
          <Route path="/security/integrity" element={<FileIntegrityPage />} />

          {/* Automation */}
          <Route path="/automation" element={<AutomationLandingPage />} />
          <Route path="/automation/rules" element={<AutomationRulesPage />} />
          <Route path="/automation/maintenance" element={<MaintenancePage />} />
          <Route path="/automation/profiles" element={<ProfilesPage />} />
          <Route path="/automation/alerts" element={<AlertsConfigPage />} />

          {/* Reports */}
          <Route path="/reports" element={<ReportsLandingPage />} />
          <Route path="/reports/actions" element={<ActionLogPage />} />
          <Route path="/reports/export" element={<ExportPage />} />

          {/* Widgets */}
          <Route path="/widgets" element={<WidgetsPage />} />

          {/* Settings */}
          <Route path="/settings" element={<SettingsLandingPage />} />
          <Route path="/settings/general" element={<SettingsGeneralPage />} />
          <Route path="/settings/appearance" element={<SettingsAppearancePage />} />
          <Route path="/settings/personalization" element={<PersonalizationPage />} />
          <Route path="/settings/safety" element={<SettingsSafetyPage />} />
          <Route path="/settings/exclusions" element={<SettingsExclusionsPage />} />
          <Route path="/settings/notifications" element={<SettingsNotificationsPage />} />
          <Route path="/settings/elevation" element={<SettingsElevationPage />} />
          <Route path="/settings/about" element={<SettingsAboutPage />} />
          <Route path="/settings/diagnostics" element={<DiagnosticsPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AppShell>
          }
        />
      </Routes>
    </Router>
  );
}
