import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  Link2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Server,
  Key,
  ShieldCheck,
  Check,
  HelpCircle,
  Play,
  Layers,
} from 'lucide-react';
import { ContractIntegrationConfig, UserRole } from '../types.ts';
import {
  fetchIntegrationConfig,
  updateIntegrationConfig,
  testContractPortalConnection,
} from '../services/contractIntegrationService.ts';

interface ContractIntegrationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigChanged?: (newConfig: ContractIntegrationConfig) => void;
  currentUserRole?: UserRole;
}

export const ContractIntegrationSettingsModal: React.FC<ContractIntegrationSettingsModalProps> = ({
  isOpen,
  onClose,
  onConfigChanged,
  currentUserRole = 'Admin',
}) => {
  const [config, setConfig] = useState<ContractIntegrationConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiUrl, setApiUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [sandboxEnabled, setSandboxEnabled] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Test connection state
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
    latencyMs?: number;
    target?: string;
  } | null>(null);

  const loadConfig = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchIntegrationConfig();
      setConfig(data);
      setApiUrl(data.apiUrl || '');
      setSandboxEnabled(data.isSandbox || false);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load integration settings.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadConfig();
      setTestResult(null);
      setSaveSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    setSaveSuccess(false);

    try {
      const res = await updateIntegrationConfig({
        apiUrl: apiUrl.trim(),
        apiKey: apiKey.trim(),
        sandboxEnabled,
      });

      setConfig(res.config);
      setSaveSuccess(true);
      if (onConfigChanged) {
        onConfigChanged(res.config);
      }
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await testContractPortalConnection();
      setTestResult({
        success: res.connected,
        message: res.message,
        latencyMs: res.latencyMs,
        target: res.target,
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Connection test failed.',
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-gray-200 my-auto text-left">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[#34383B] text-white rounded-t-2xl flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF7900] flex items-center justify-center text-white shadow-sm font-bold">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[#FF7900] font-semibold">
                INGRAIN System Integration
              </span>
              <h3 className="text-lg sm:text-xl font-bold text-white">
                Contract Management Portal Gateway
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-[#34383B]">
          {isLoading ? (
            <div className="py-12 text-center text-gray-500">
              <RefreshCw className="w-6 h-6 mx-auto animate-spin text-[#FF7900] mb-2" />
              <span>Verifying Integration Status...</span>
            </div>
          ) : (
            <>
              {/* Status Banner */}
              <div
                className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                  config?.configured
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                    : 'bg-amber-50/80 border-amber-200 text-amber-950'
                }`}
              >
                <div className="flex items-start gap-3">
                  {config?.configured ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h4 className="font-bold text-sm">
                      {config?.status || 'Contract Integration Not Connected'}
                    </h4>
                    <p className="text-xs mt-0.5 text-gray-600">
                      {config?.message}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isTesting}
                  onClick={handleTestConnection}
                  className="shrink-0 px-3 py-1.5 rounded-lg border border-gray-300 hover:border-gray-400 bg-white text-xs font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {isTesting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FF7900]" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  <span>Test Connection</span>
                </button>
              </div>

              {/* Test Result Feedback */}
              {testResult && (
                <div
                  className={`p-3 rounded-lg border text-xs flex items-start gap-2.5 ${
                    testResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {testResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className="font-bold">{testResult.message}</p>
                    {testResult.latencyMs !== undefined && (
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Latency: {testResult.latencyMs}ms • Target: {testResult.target}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Configuration Form */}
              <form onSubmit={handleSave} className="space-y-5">
                <div className="border-t border-gray-200 pt-4">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#34383B] mb-3 flex items-center gap-2">
                    <Server className="w-4 h-4 text-[#FF7900]" />
                    <span>Connection Credentials & Mode</span>
                  </h4>

                  {/* Simulator / Sandbox Toggle */}
                  <div className="p-3.5 rounded-xl bg-orange-50/60 border border-orange-200 mb-4 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="font-bold text-xs text-[#34383B] block">
                        INGRAIN Contract Management Sandbox / Simulator
                      </span>
                      <p className="text-[11px] text-gray-600">
                        Enable built-in simulator gateway for immediate live end-to-end testing of buttons, contract creation, duplicate prevention, and status workflows.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                      <input
                        type="checkbox"
                        checked={sandboxEnabled}
                        onChange={(e) => setSandboxEnabled(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#FF7900]" />
                    </label>
                  </div>

                  {/* External API URL */}
                  <div className="space-y-1.5 mb-4">
                    <label className="block text-xs font-semibold text-[#34383B]">
                      Contract Portal API Base URL
                    </label>
                    <input
                      type="url"
                      value={apiUrl}
                      onChange={(e) => setApiUrl(e.target.value)}
                      placeholder="e.g. https://contracts.ingrain.in/api"
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono text-[#34383B] focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
                    />
                    <p className="text-[11px] text-gray-500">
                      Target server URL hosting the INGRAIN Contract & Proposal Management backend.
                    </p>
                  </div>

                  {/* API Secret Key */}
                  <div className="space-y-1.5 mb-4">
                    <label className="block text-xs font-semibold text-[#34383B]">
                      Authorization Secret Token / API Key
                    </label>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder={config?.hasApiKey ? '••••••••••••••••' : 'Enter API secret key'}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono text-[#34383B] focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
                    />
                    <p className="text-[11px] text-gray-500">
                      Bearer token passed securely in backend-to-backend authorization headers. Never exposed in browser code.
                    </p>
                  </div>
                </div>

                {/* Configuration Requirements Checklist */}
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-gray-700">
                    <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
                    <span>Integration Requirements</span>
                  </div>
                  <ul className="space-y-1 text-gray-600 list-disc list-inside text-[11px]">
                    <li>Target endpoint receives standard JSON payload with project registration data.</li>
                    <li>Uses unique <code>project_registration_id</code> for duplicate matching.</li>
                    <li>Returns <code>contract_id</code> and direct <code>contract_url</code> upon creation.</li>
                    <li>Preserves legal clauses and signed document terms during synchronisation.</li>
                  </ul>
                </div>

                {/* Error Banner */}
                {errorMessage && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                    {errorMessage}
                  </div>
                )}

                {/* Save Confirmation */}
                {saveSuccess && (
                  <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-xs flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" />
                    <span>Configuration updated successfully!</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-white font-bold text-xs shadow-sm transition-all ${
                      isSaving
                        ? 'bg-gray-400 cursor-not-allowed'
                        : 'bg-[#FF7900] hover:bg-[#E06A00] cursor-pointer'
                    }`}
                  >
                    {isSaving ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save Configuration</span>
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 rounded-b-2xl flex items-center justify-between shrink-0">
          <div className="text-[11px] text-gray-400">
            INGRAIN Project Registration & Contract Management Interoperability Layer
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
