import React from 'react';

interface SwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
  dimmed?: boolean;
}

export const Switch: React.FC<SwitchProps> = ({ checked, onChange, label, disabled, dimmed }) => (
  <button
    type="button"
    className="sw"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    style={dimmed ? { opacity: 0.4 } : undefined}
    onClick={onChange}
  />
);
