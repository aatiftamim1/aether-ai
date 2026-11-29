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

      <button className="icon-btn" title="Share conversation" aria-label="Share" onClick={onShare}>
        <Icon name="share" size={18} />
      </button>

      <Dropdown trigger={<Icon name="more" size={18} />} triggerClass="icon-btn" label="More options" align="right">
        <DropdownItem icon="message">Rename</DropdownItem>
        <DropdownItem icon="pin">Pin conversation</DropdownItem>
        <DropdownItem icon="bookmark">Save</DropdownItem>
        <DropdownItem icon="share">Share</DropdownItem>
        <DropdownSep />
        <DropdownItem icon="trash" danger>Delete</DropdownItem>
      </Dropdown>
    </header>
  );
}

export default memo(TopBar);
