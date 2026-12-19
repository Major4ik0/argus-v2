import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Home } from './Home.jsx';
import { Finished, Lobby } from './MatchScreens.jsx';
import { Tutorial } from './Tutorial.jsx';
import { Editor } from './Editor.jsx';

const roots = new WeakMap();
const screens = { Home, Lobby, Finished, Tutorial, Editor };

function mount(container, name, props) {
  let root = roots.get(container);
  if (!root) {
    root = createRoot(container);
    roots.set(container,root);
  }
  const Component = screens[name];
  flushSync(()=>root.render(<Component {...props} />));
}

function clear(container) {
  const root = roots.get(container);
  if (!root) return;
  root.unmount();
  roots.delete(container);
}

globalThis.TavernReact = Object.freeze({ mount, clear });
const editor = document.getElementById('tavern-editor');
if (editor) mount(editor, 'Editor', {});
