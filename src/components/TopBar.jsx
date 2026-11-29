import Icon from './Icon.jsx';
import Dropdown, { DropdownItem, DropdownSep } from './Dropdown.jsx';
import { MODELS } from '../data/navigation.js';
import { memo } from 'react';

function TopBar({ title, onToggleSidebar, model, onModelChange, showModel = true, onShare }) {
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onToggleSidebar} aria-label="Toggle sidebar" title="Toggle sidebar">
        <Icon name="menu" size={19} />
      </button>
      <span className="topbar-title">{title}</span>

      {showModel ? (
        <Dropdown
          className="hide-mobile" triggerClass="dropdown-trigger model-select" label="Model selector"
          trigger={<><Icon name="sparkles" size={14} /> {model} <Icon name="chevron-down" size={13} /></>}
        >
          {MODELS.map((m) => (
            <DropdownItem key={m} active={m === model} onClick={() => onModelChange?.(m)}>{m}</DropdownItem>
          ))}
        </Dropdown>
      ) : null}

      <button className="icon-btn" title="Sharing is not implemented in this build" aria-label="Share" disabled>
        <Icon name="share" size={18} />
      </button>

      <Dropdown trigger={<Icon name="more" size={18} />} triggerClass="icon-btn" label="More options" align="right">
        <DropdownItem icon="message" disabled title="Rename is not implemented in this build">Rename</DropdownItem>
        <DropdownItem icon="pin" disabled title="Pin is not implemented in this build">Pin conversation</DropdownItem>
        <DropdownItem icon="bookmark" disabled title="Save is not implemented in this build">Save</DropdownItem>
        <DropdownItem icon="share" disabled title="Sharing is not implemented in this build">Share</DropdownItem>
        <DropdownSep />
        <DropdownItem icon="trash" danger disabled title="Delete is not implemented in this build">Delete</DropdownItem>
      </Dropdown>
    </header>
  );
}

export default memo(TopBar);
