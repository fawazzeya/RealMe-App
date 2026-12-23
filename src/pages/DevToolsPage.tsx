import React from 'react';
import { Icon } from '../components/Icon';
import { PacketLogEntry } from '../lib/types';

interface DevToolsPageProps {
  logs: PacketLogEntry[];
  onReconnect: () => void;
  onDisconnect: () => void;
  onClearLogs: () => void;
  onCopyLogs: () => void;
}

export const DevToolsPage: React.FC<DevToolsPageProps> = ({
  logs,
  onReconnect,
  onDisconnect,
  onClearLogs,
  onCopyLogs,
}) => (
  <div className="page enter" data-page="dev">
    <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
      <div className="grow">
        <h2>Dev tools</h2>
        <div className="sub">Simulated TX / RX packet log</div>
      </div>
      <button type="button" className="btn press" onClick={onReconnect}>
        Reconnect
      </button>
      <button type="button" className="btn press" onClick={onDisconnect}>
        Disconnect
      </button>
      <button type="button" className="btn press" onClick={onClearLogs}>
        Clear
      </button>
      <button type="button" className="btn pri press" onClick={onCopyLogs}>
        <Icon name="info" />
        <span>Copy log</span>
      </button>
    </div>

    <div className="card pad devlog" style={{ '--i': 1 } as React.CSSProperties}>
      {logs.length === 0 ? (
        <div className="note">No packets logged yet. Change a setting to inspect TX/RX frames.</div>
      ) : (
        logs.map((entry, idx) => (
          <div
            key={idx}
            className={entry.dir === 'TX' ? 'tx' : entry.dir === 'NOTE' ? 'note' : ''}
            style={{ marginBottom: 4 }}
          >
            [{entry.at}] {entry.dir.padEnd(4, ' ')} {entry.human}
            {entry.hex ? `\n           ${entry.hex}` : ''}
          </div>
        ))
      )}
    </div>
  </div>
);
