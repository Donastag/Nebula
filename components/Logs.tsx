import React from 'react';
import { GlassCard } from './ui/GlassCard';
import { MOCK_LOGS } from '../constants';

export const Logs: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl font-display font-bold text-white">System Logs</h2>
        <p className="text-gray-400 font-tech">Audit trail and transmission history.</p>
      </div>

      <GlassCard className="overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-white/5 text-gray-400 font-tech uppercase text-xs tracking-wider">
            <tr>
              <th className="p-6">Status</th>
              <th className="p-6">Event Type</th>
              <th className="p-6">Message</th>
              <th className="p-6 text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {MOCK_LOGS.map((log) => (
              <tr key={log.id} className="hover:bg-white/5 transition-colors group">
                <td className="p-6">
                  <span className={`
                    inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                    ${log.status === 'success' ? 'bg-green-400/10 text-green-400 border border-green-400/20' : 
                      log.status === 'error' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 
                      'bg-blue-400/10 text-blue-400 border border-blue-400/20'}
                  `}>
                    {log.status}
                  </span>
                </td>
                <td className="p-6 text-white font-medium capitalize">{log.type}</td>
                <td className="p-6 text-gray-400 group-hover:text-gray-200">{log.message}</td>
                <td className="p-6 text-right text-gray-500 font-tech">{log.timestamp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
};