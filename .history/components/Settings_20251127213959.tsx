import React, { useState, useEffect } from 'react';
import { GlassCard } from './ui/GlassCard';
import { NeonButton } from './ui/NeonButton';
import { Save, Shield, Server, Play, Terminal, Mail, TestTube } from 'lucide-react';
import { runBirthdayScheduler, runEmailSender, testSMTPConnection, sendTestEmail, saveSMTPSettings, loadSMTPSettings, checkAuthStatus, checkSettingsTable, getSystemStatus } from '../services/supabase';

export const Settings: React.FC = () => {
  const [schedulerLoading, setSchedulerLoading] = useState(false);
  const [senderLoading, setSenderLoading] = useState(false);
  const [testConnectionLoading, setTestConnectionLoading] = useState(false);
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [showTestEmailModal, setShowTestEmailModal] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [tableExists, setTableExists] = useState(false);
  const [systemStatus, setSystemStatus] = useState<any>(null);

  // SMTP settings state
  const [smtpHost, setSmtpHost] = useState('smtp.nebula-mail.io');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUsername, setSmtpUsername] = useState('admin@nebula.io');
  const [smtpPassword, setSmtpPassword] = useState('');

  // Load SMTP settings on component mount
  useEffect(() => {
    const loadSettings = async () => {
      // Check authentication status first
      const { authenticated } = await checkAuthStatus();
      setIsAuthenticated(authenticated);
      setAuthChecked(true);

      if (!authenticated) {
        setLastAction("⚠️ Please log in to save SMTP settings.");
        return;
      }

      // Check if settings table exists
      const { tableExists } = await checkSettingsTable();
      setTableExists(tableExists);

      if (!tableExists) {
        setLastAction("⚠️ Database setup required. Please run the migration script.");
        return;
      }

      // Load system status for live monitoring
      try {
        const { data: status } = await getSystemStatus();
        setSystemStatus(status);
      } catch (error) {
        console.log('Could not load system status:', error);
      }

      const { data, error } = await loadSMTPSettings();
      if (error) {
        console.error('Error loading SMTP settings:', error);
        setLastAction(`Error loading settings: ${error.message}`);
        return;
      }
      if (data) {
        setSmtpHost(data.smtp_host || 'smtp.nebula-mail.io');
        setSmtpPort(data.smtp_port?.toString() || '587');
        setSmtpUsername(data.smtp_username || 'admin@nebula.io');
        setSmtpPassword(data.smtp_password || '');
      }
    };
    loadSettings();
  }, []);

  const handleRunScheduler = async () => {
    setSchedulerLoading(true);
    try {
      const { error } = await runBirthdayScheduler();
      if (error) throw error;
      setLastAction("Scheduler job completed successfully.");
    } catch (e) {
      setLastAction("Error running scheduler. Check console.");
      console.error(e);
    } finally {
      setSchedulerLoading(false);
    }
  };

  const handleRunSender = async () => {
    setSenderLoading(true);
    try {
      const { error } = await runEmailSender();
      if (error) throw error;
      setLastAction("Email sender queue processed.");
    } catch (e) {
      setLastAction("Error running sender. Check console.");
      console.error(e);
    } finally {
      setSenderLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setTestConnectionLoading(true);
    setConnectionStatus('testing');
    try {
      const { error } = await testSMTPConnection();
      if (error) throw error;
      setLastAction("✅ SMTP connection test successful.");
      setConnectionStatus('success');
    } catch (e) {
      setLastAction("❌ SMTP connection test failed. Check your settings.");
      setConnectionStatus('error');
      console.error(e);
    } finally {
      setTestConnectionLoading(false);
      // Reset status after 5 seconds
      setTimeout(() => setConnectionStatus('idle'), 5000);
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmail.trim()) return;
    setTestEmailLoading(true);
    try {
      const { error } = await sendTestEmail(testEmail);
      if (error) throw error;
      setLastAction(`✅ Test email sent to ${testEmail}.`);
      setShowTestEmailModal(false);
      setTestEmail('');
    } catch (e) {
      setLastAction("❌ Failed to send test email. Check console.");
      console.error(e);
    } finally {
      setTestEmailLoading(false);
    }
  };

  const handleSaveConfiguration = async () => {
    if (!isAuthenticated) {
      setLastAction("❌ Please log in to save SMTP settings.");
      return;
    }

    if (!tableExists) {
      setLastAction("❌ Database setup required. Please run the migration script.");
      return;
    }

    setSaveLoading(true);
    try {
      const { error } = await saveSMTPSettings({
        smtp_host: smtpHost,
        smtp_port: parseInt(smtpPort),
        smtp_username: smtpUsername,
        smtp_password: smtpPassword,
      });
      if (error) throw error;
      setLastAction("✅ SMTP configuration saved successfully.");
    } catch (e: any) {
      const errorMessage = e.message || 'Failed to save SMTP configuration';
      setLastAction(`❌ ${errorMessage}`);
      console.error(e);
    } finally {
      setSaveLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10">
      <div>
        <h2 className="text-3xl font-display font-bold text-white">System Configuration</h2>
        <p className="text-gray-400 font-tech">Adjust protocol parameters and server links.</p>
      </div>

      <GlassCard className="p-8">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/5">
          <Server className="text-neon-blue w-6 h-6" />
          <div>
            <h3 className="text-xl font-bold">SMTP Gateway</h3>
            <p className="text-sm text-gray-400">Configure email delivery settings and test connectivity</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm text-gray-400">Host Server</label>
            <input
              type="text"
              value={smtpHost}
              onChange={(e) => setSmtpHost(e.target.value)}
              className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-neon-blue focus:outline-none transition-colors"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-gray-400">Port</label>
            <input
              type="text"
              value={smtpPort}
              onChange={(e) => setSmtpPort(e.target.value)}
              className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-neon-blue focus:outline-none transition-colors"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-gray-400">Username</label>
            <input
              type="text"
              value={smtpUsername}
              onChange={(e) => setSmtpUsername(e.target.value)}
              className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-neon-blue focus:outline-none transition-colors"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-gray-400">Password</label>
            <input
              type="password"
              value={smtpPassword}
              onChange={(e) => setSmtpPassword(e.target.value)}
              placeholder="Enter SMTP password"
              className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-neon-blue focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div className="mt-6 p-4 bg-white/5 rounded-xl border border-white/5">
          <h4 className="text-sm font-semibold text-white mb-3">Testing Options</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-gray-400">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <TestTube className="w-3 h-3 text-neon-blue" />
                <span className="font-medium text-neon-blue">Test Connection</span>
              </div>
              <p>Verifies SMTP server connectivity and authentication without sending emails.</p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Mail className="w-3 h-3 text-neon-purple" />
                <span className="font-medium text-neon-purple">Send Test Email</span>
              </div>
              <p>Sends a test email to verify end-to-end delivery and template rendering.</p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row justify-end gap-3">
          <div className="flex gap-3">
            <NeonButton
              icon={<TestTube className="w-4 h-4" />}
              variant="secondary"
              onClick={handleTestConnection}
              loading={testConnectionLoading}
            >
              Test Connection
            </NeonButton>
            <NeonButton
              icon={<Mail className="w-4 h-4" />}
              variant="secondary"
              onClick={() => setShowTestEmailModal(true)}
            >
              Send Test Email
            </NeonButton>
          </div>
          
          {connectionStatus !== 'idle' && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg border">
              {connectionStatus === 'testing' && (
                <>
                  <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
                  <span className="text-yellow-400 text-sm">Testing connection...</span>
                </>
              )}
              {connectionStatus === 'success' && (
                <>
                  <div className="w-2 h-2 bg-green-400 rounded-full" />
                  <span className="text-green-400 text-sm">Connection OK</span>
                </>
              )}
              {connectionStatus === 'error' && (
                <>
                  <div className="w-2 h-2 bg-red-400 rounded-full" />
                  <span className="text-red-400 text-sm">Connection Failed</span>
                </>
              )}
            </div>
          )}
          
          <NeonButton 
            icon={<Save className="w-4 h-4" />}
            onClick={handleSaveConfiguration}
            loading={saveLoading}
            disabled={!isAuthenticated || !tableExists}
          >
            {!isAuthenticated ? 'Login Required' : !tableExists ? 'Database Setup Required' : 'Save Configuration'}
          </NeonButton>
        </div>
      </GlassCard>

      {/* System Status Monitor */}
      <GlassCard className="p-8">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/5">
          <Terminal className="text-green-400 w-6 h-6" />
          <div>
            <h3 className="text-xl font-bold">System Status Monitor</h3>
            <p className="text-sm text-gray-400">Live system statistics and database monitoring</p>
          </div>
        </div>

        {systemStatus ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                <h4 className="font-bold text-white mb-2">Database Status</h4>
                <p className="text-sm text-gray-400">
                  Connection: <span className="text-green-400">✅ {systemStatus.database.connected ? 'Connected' : 'Disconnected'}</span>
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Tables: {Object.keys(systemStatus.database.tables || {}).length} active
                </p>
              </div>
              
              <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                <h4 className="font-bold text-white mb-2">Email Statistics</h4>
                <p className="text-sm text-gray-400">
                  Total Contacts: <span className="text-neon-blue">{systemStatus.statistics?.total_contacts || 0}</span>
                </p>
                <p className="text-sm text-gray-400">
                  Emails Sent Today: <span className="text-neon-purple">{systemStatus.statistics?.emails_sent_today || 0}</span>
                </p>
              </div>
              
              <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                <h4 className="font-bold text-white mb-2">Job Queue</h4>
                <p className="text-sm text-gray-400">
                  Pending Jobs: <span className="text-yellow-400">{systemStatus.statistics?.pending_jobs || 0}</span>
                </p>
                <p className="text-sm text-gray-400">
                  Failed Emails: <span className="text-red-400">{systemStatus.statistics?.failed_emails || 0}</span>
                </p>
              </div>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-white/5">
              <h4 className="font-bold text-white mb-2">SMTP Configuration</h4>
              <p className="text-sm text-gray-400">
                Status: <span className={systemStatus.system?.smtp_configured ? 'text-green-400' : 'text-yellow-400'}>
                  {systemStatus.system?.smtp_configured ? '✅ Configured' : '⚠️ Not Configured'}
                </span>
              </p>
              {systemStatus.system?.smtp_host && (
                <p className="text-sm text-gray-400">
                  Host: <span className="text-neon-blue">{systemStatus.system.smtp_host}</span>
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Last Updated: {new Date(systemStatus.timestamp).toLocaleString()}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-2 border-neon-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading system status...</p>
          </div>
        )}
      </GlassCard>

      {/* System Status Monitor */}
      <GlassCard className="p-8">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/5">
          <Terminal className="text-green-400 w-6 h-6" />
          <div>
            <h3 className="text-xl font-bold">System Status Monitor</h3>
            <p className="text-sm text-gray-400">Live system statistics and database monitoring</p>
          </div>
        </div>

        {systemStatus ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                <h4 className="font-bold text-white mb-2">Database Status</h4>
                <p className="text-sm text-gray-400">
                  Connection: <span className="text-green-400">✅ {systemStatus.database.connected ? 'Connected' : 'Disconnected'}</span>
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Tables: {Object.keys(systemStatus.database.tables || {}).length} active
                </p>
              </div>
              
              <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                <h4 className="font-bold text-white mb-2">Email Statistics</h4>
                <p className="text-sm text-gray-400">
                  Total Contacts: <span className="text-neon-blue">{systemStatus.statistics?.total_contacts || 0}</span>
                </p>
                <p className="text-sm text-gray-400">
                  Emails Sent Today: <span className="text-neon-purple">{systemStatus.statistics?.emails_sent_today || 0}</span>
                </p>
              </div>
              
              <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                <h4 className="font-bold text-white mb-2">Job Queue</h4>
                <p className="text-sm text-gray-400">
                  Pending Jobs: <span className="text-yellow-400">{systemStatus.statistics?.pending_jobs || 0}</span>
                </p>
                <p className="text-sm text-gray-400">
                  Failed Emails: <span className="text-red-400">{systemStatus.statistics?.failed_emails || 0}</span>
                </p>
              </div>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-white/5">
              <h4 className="font-bold text-white mb-2">SMTP Configuration</h4>
              <p className="text-sm text-gray-400">
                Status: <span className={systemStatus.system?.smtp_configured ? 'text-green-400' : 'text-yellow-400'}>
                  {systemStatus.system?.smtp_configured ? '✅ Configured' : '⚠️ Not Configured'}
                </span>
              </p>
              {systemStatus.system?.smtp_host && (
                <p className="text-sm text-gray-400">
                  Host: <span className="text-neon-blue">{systemStatus.system.smtp_host}</span>
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Last Updated: {new Date(systemStatus.timestamp).toLocaleString()}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-2 border-neon-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading system status...</p>
          </div>
        )}
      </GlassCard>

      <GlassCard className="p-8">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/5">
          <Terminal className="text-green-400 w-6 h-6" />
          <h3 className="text-xl font-bold">Manual Overrides</h3>
        </div>
        
        <p className="text-gray-400 text-sm mb-6">
          Force-trigger edge functions for testing or emergency execution. These usually run on a cron schedule.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 rounded-xl border border-white/5">
             <h4 className="font-bold text-white mb-2">Birthday Scheduler</h4>
             <p className="text-xs text-gray-400 mb-4">Scans contacts for today's birthdays and creates pending jobs.</p>
             <NeonButton 
               variant="secondary" 
               onClick={handleRunScheduler} 
               loading={schedulerLoading}
               icon={<Play className="w-4 h-4" />}
               className="w-full"
             >
               Run Scheduler
             </NeonButton>
          </div>

          <div className="p-4 bg-white/5 rounded-xl border border-white/5">
             <h4 className="font-bold text-white mb-2">Email Processor</h4>
             <p className="text-xs text-gray-400 mb-4">Checks for pending jobs scheduled for now and sends emails.</p>
             <NeonButton 
               variant="secondary" 
               onClick={handleRunSender} 
               loading={senderLoading}
               icon={<Play className="w-4 h-4" />}
               className="w-full"
             >
               Process Queue
             </NeonButton>
          </div>
        </div>
        
        {lastAction && (
          <div className="mt-4 p-3 bg-black/30 border border-white/10 rounded-lg text-xs font-tech text-neon-blue">
            <span className="text-gray-500 mr-2">[{new Date().toLocaleTimeString()}]</span>
            {lastAction}
          </div>
        )}
      </GlassCard>

      <GlassCard className="p-8">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/5">
          <Shield className="text-neon-pink w-6 h-6" />
          <h3 className="text-xl font-bold">API Access</h3>
        </div>
        
        <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400">Gemini API Key</label>
              <div className="flex gap-2 mt-1">
                  <input type="password" value={(import.meta as any).env?.VITE_GEMINI_API_KEY ? "••••••••••••••••••" : "******************"} disabled className="flex-1 bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 text-gray-500 cursor-not-allowed" />
                  <button className="px-4 py-2 bg-white/5 rounded-lg text-sm text-neon-pink hover:bg-white/10 transition-colors">Rotate</button>
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-400">Supabase URL</label>
              <input type="text" value={(import.meta as any).env?.VITE_SUPABASE_URL ? "••••••••••••••••••" : "******************"} disabled className="w-full mt-1 bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 text-gray-500 cursor-not-allowed" />
            </div>
        </div>
      </GlassCard>

      {/* System Status Monitor */}
      <GlassCard className="p-8">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/5">
          <Terminal className="text-green-400 w-6 h-6" />
          <div>
            <h3 className="text-xl font-bold">System Status Monitor</h3>
            <p className="text-sm text-gray-400">Live system statistics and database monitoring</p>
          </div>
        </div>

        {systemStatus ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                <h4 className="font-bold text-white mb-2">Database Status</h4>
                <p className="text-sm text-gray-400">
                  Connection: <span className="text-green-400">✅ {systemStatus.database.connected ? 'Connected' : 'Disconnected'}</span>
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Tables: {Object.keys(systemStatus.database.tables || {}).length} active
                </p>
              </div>
              
              <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                <h4 className="font-bold text-white mb-2">Email Statistics</h4>
                <p className="text-sm text-gray-400">
                  Total Contacts: <span className="text-neon-blue">{systemStatus.statistics?.total_contacts || 0}</span>
                </p>
                <p className="text-sm text-gray-400">
                  Emails Sent Today: <span className="text-neon-purple">{systemStatus.statistics?.emails_sent_today || 0}</span>
                </p>
              </div>
              
              <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                <h4 className="font-bold text-white mb-2">Job Queue</h4>
                <p className="text-sm text-gray-400">
                  Pending Jobs: <span className="text-yellow-400">{systemStatus.statistics?.pending_jobs || 0}</span>
                </p>
                <p className="text-sm text-gray-400">
                  Failed Emails: <span className="text-red-400">{systemStatus.statistics?.failed_emails || 0}</span>
                </p>
              </div>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-white/5">
              <h4 className="font-bold text-white mb-2">SMTP Configuration</h4>
              <p className="text-sm text-gray-400">
                Status: <span className={systemStatus.system?.smtp_configured ? 'text-green-400' : 'text-yellow-400'}>
                  {systemStatus.system?.smtp_configured ? '✅ Configured' : '⚠️ Not Configured'}
                </span>
              </p>
              {systemStatus.system?.smtp_host && (
                <p className="text-sm text-gray-400">
                  Host: <span className="text-neon-blue">{systemStatus.system.smtp_host}</span>
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Last Updated: {new Date(systemStatus.timestamp).toLocaleString()}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-2 border-neon-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading system status...</p>
          </div>
        )}
      </GlassCard>

      {showTestEmailModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowTestEmailModal(false)}>
          <div className="bg-royal-900 border border-white/10 rounded-2xl p-8 w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-6">
              <Mail className="w-6 h-6 text-neon-blue" />
              <h4 className="text-xl font-bold text-white">Send Test Email</h4>
            </div>
            
            <p className="text-gray-400 text-sm mb-6">
              Enter an email address to send a test message and verify your SMTP configuration.
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Email Address</label>
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="test@example.com"
                  className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-neon-blue focus:outline-none transition-colors"
                  autoFocus
                />
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowTestEmailModal(false);
                    setTestEmail('');
                  }}
                  className="px-6 py-3 text-gray-400 hover:text-white transition-colors font-medium"
                >
                  Cancel
                </button>
                <NeonButton 
                  onClick={handleSendTestEmail} 
                  variant="primary" 
                  icon={<Mail className="w-4 h-4" />}
                  loading={testEmailLoading}
                  disabled={!testEmail.trim() || testEmailLoading}
                >
                  {testEmailLoading ? 'Sending...' : 'Send Test Email'}
                </NeonButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
