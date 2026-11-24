import {
  getRemoteConfig,
  fetchAndActivate,
  getValue,
  isSupported,
  RemoteConfig,
} from 'firebase/remote-config';
import { getFirebaseApp, checkFirebaseConfig } from './client';

export interface RemoteConfigValues {
  opinion_compare_enabled: boolean;
  rural_diagnostics_enabled: boolean;
  care_access_enabled: boolean;
  emergency_simulation_enabled: boolean;
  emergency_sim_enabled: boolean;
  cloud_fallback_enabled: boolean;
  provider_requests_enabled: boolean;
  saved_demos_enabled: boolean;
  synthetic_workspace_enabled: boolean;
  local_input_max_chars: number;
  max_note_chars: number;
}

// Safe bundled defaults meeting #BuildHybridAI contest specifications
export const DEFAULT_CONFIG: RemoteConfigValues = {
  opinion_compare_enabled: true,
  rural_diagnostics_enabled: true,
  care_access_enabled: true,
  emergency_simulation_enabled: true,
  emergency_sim_enabled: true,
  cloud_fallback_enabled: true,
  provider_requests_enabled: true,
  saved_demos_enabled: false, // Default false until emulator-verified
  synthetic_workspace_enabled: true,
  local_input_max_chars: 4000, // Hardware-tested local budget
  max_note_chars: 12000,
};

let remoteConfigInstance: RemoteConfig | null = null;
let currentValues: RemoteConfigValues = { ...DEFAULT_CONFIG };

/**
 * Initializes and fetches Firebase Remote Config with safe bundled defaults.
 * Remote Config can disable cloud features or adjust UI thresholds, but NEVER grants user consent
 * or acts as a security authorization boundary.
 */
export async function initRemoteConfig(): Promise<RemoteConfigValues> {
  const isAvailable = await isSupported().catch(() => false);
  if (!isAvailable) {
    return currentValues;
  }

  const configStatus = checkFirebaseConfig();
  if (!configStatus.isConfigured) {
    return currentValues;
  }

  const app = getFirebaseApp(false);
  if (!app) {
    return currentValues;
  }

  try {
    if (!remoteConfigInstance) {
      remoteConfigInstance = getRemoteConfig(app);
      remoteConfigInstance.settings = {
        minimumFetchIntervalMillis: import.meta.env.DEV ? 10000 : 3600000,
        fetchTimeoutMillis: 5000,
      };
      remoteConfigInstance.defaultConfig = {
        opinion_compare_enabled: DEFAULT_CONFIG.opinion_compare_enabled,
        rural_diagnostics_enabled: DEFAULT_CONFIG.rural_diagnostics_enabled,
        care_access_enabled: DEFAULT_CONFIG.care_access_enabled,
        emergency_simulation_enabled: DEFAULT_CONFIG.emergency_simulation_enabled,
        emergency_sim_enabled: DEFAULT_CONFIG.emergency_sim_enabled,
        cloud_fallback_enabled: DEFAULT_CONFIG.cloud_fallback_enabled,
        provider_requests_enabled: DEFAULT_CONFIG.provider_requests_enabled,
        saved_demos_enabled: DEFAULT_CONFIG.saved_demos_enabled,
        synthetic_workspace_enabled: DEFAULT_CONFIG.synthetic_workspace_enabled,
        local_input_max_chars: DEFAULT_CONFIG.local_input_max_chars,
        max_note_chars: DEFAULT_CONFIG.max_note_chars,
      };
    }

    await fetchAndActivate(remoteConfigInstance);

    const opinionCompareEnabled = getValue(remoteConfigInstance, 'opinion_compare_enabled').asBoolean();
    
    // Support care_access_enabled alias for rural_diagnostics_enabled
    const careAccessVal = getValue(remoteConfigInstance, 'care_access_enabled');
    const ruralDiagVal = getValue(remoteConfigInstance, 'rural_diagnostics_enabled');
    const ruralDiagnosticsEnabled =
      careAccessVal.getSource() !== 'static'
        ? careAccessVal.asBoolean()
        : ruralDiagVal.getSource() !== 'static'
        ? ruralDiagVal.asBoolean()
        : DEFAULT_CONFIG.rural_diagnostics_enabled;

    // Support emergency_sim_enabled alias for emergency_simulation_enabled
    const emergencySimVal = getValue(remoteConfigInstance, 'emergency_sim_enabled');
    const emergencySimulationVal = getValue(remoteConfigInstance, 'emergency_simulation_enabled');
    const emergencySimulationEnabled =
      emergencySimVal.getSource() !== 'static'
        ? emergencySimVal.asBoolean()
        : emergencySimulationVal.getSource() !== 'static'
        ? emergencySimulationVal.asBoolean()
        : DEFAULT_CONFIG.emergency_simulation_enabled;

    const cloudEnabled = getValue(remoteConfigInstance, 'cloud_fallback_enabled').asBoolean();
    const providerRequestsEnabled = getValue(remoteConfigInstance, 'provider_requests_enabled').asBoolean();

    const savedDemosVal = getValue(remoteConfigInstance, 'saved_demos_enabled');
    const savedDemosEnabled =
      savedDemosVal.getSource() !== 'static'
        ? savedDemosVal.asBoolean()
        : DEFAULT_CONFIG.saved_demos_enabled;

    const synthVal = getValue(remoteConfigInstance, 'synthetic_workspace_enabled');
    const synthWorkspaceEnabled =
      synthVal.getSource() !== 'static'
        ? synthVal.asBoolean()
        : DEFAULT_CONFIG.synthetic_workspace_enabled;

    // Local input guardrail limit (500 to 10000 characters)
    const rawLocalChars = getValue(remoteConfigInstance, 'local_input_max_chars').asNumber();
    const boundedLocalMaxChars = Math.min(
      Math.max(rawLocalChars || DEFAULT_CONFIG.local_input_max_chars, 500),
      10000
    );

    // Total note input limit (500 to 50000 characters)
    const rawMaxChars = getValue(remoteConfigInstance, 'max_note_chars').asNumber();
    const boundedMaxChars = Math.min(
      Math.max(rawMaxChars || DEFAULT_CONFIG.max_note_chars, 500),
      50000
    );

    currentValues = {
      opinion_compare_enabled: opinionCompareEnabled,
      rural_diagnostics_enabled: ruralDiagnosticsEnabled,
      care_access_enabled: ruralDiagnosticsEnabled,
      emergency_simulation_enabled: emergencySimulationEnabled,
      emergency_sim_enabled: emergencySimulationEnabled,
      cloud_fallback_enabled: cloudEnabled,
      provider_requests_enabled: providerRequestsEnabled,
      saved_demos_enabled: savedDemosEnabled,
      synthetic_workspace_enabled: synthWorkspaceEnabled,
      local_input_max_chars: boundedLocalMaxChars,
      max_note_chars: boundedMaxChars,
    };
  } catch (err) {
    // Fail-safe: keep manual and local flows fully available
    console.warn(
      '[Remote Config] Fetch notice (using bundled defaults):',
      err instanceof Error ? err.message : String(err)
    );
  }

  return currentValues;
}

export function getRemoteConfigValues(): RemoteConfigValues {
  return currentValues;
}
