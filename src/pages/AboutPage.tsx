import React from 'react';
import { Icon } from '../components/Icon';
import { ABOUT_LICENSE_BODY, ABOUT_TAGLINE, APP_VERSION } from '../lib/strings';

export const AboutPage: React.FC = () => (
  <div className="page narrow enter" data-page="about">
    <div className="card hero" style={{ '--i': 0 } as React.CSSProperties}>
      <div className="logoBig" aria-hidden="true">
        <Icon name="budL" />
        <Icon name="budR" />
      </div>
      <div className="herot">
        <h2 style={{ margin: 0, fontSize: 22 }}>QuickBuds</h2>
        <div className="s">Version {APP_VERSION} · Web edition</div>
        <div className="s" style={{ marginTop: 8 }}>{ABOUT_TAGLINE}</div>
      </div>
    </div>

    <div className="btnrow" style={{ '--i': 1 } as React.CSSProperties}>
      <a
        className="btn press"
        href="https://github.com/fawazzeya/QuickBuds"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Icon name="github" />
        <span>GitHub</span>
      </a>
      <a
        className="btn press"
        href="https://ko-fi.com/fawazzeya"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Icon name="kofi" />
        <span>Ko-fi</span>
      </a>
      <a
        className="btn press"
        href="https://discord.gg/quickbuds"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Icon name="discord" />
        <span>Discord</span>
      </a>
    </div>

    <div className="card pad" style={{ '--i': 2 } as React.CSSProperties}>
      <div className="t" style={{ marginBottom: 6 }}>License</div>
      <div className="prose">{ABOUT_LICENSE_BODY}</div>
    </div>
  </div>
);
