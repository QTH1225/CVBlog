(() => {
  let version;
  let panel;
  const events = new EventSource('/__dev/events');
  events.onmessage = event => {
    const state = JSON.parse(event.data);
    if (state.error) {
      if (!panel) {
        panel = document.createElement('pre');
        panel.setAttribute('role', 'alert');
        panel.style.cssText = 'position:fixed;inset:auto 12px 12px;z-index:9999;max-height:45vh;overflow:auto;padding:16px;margin:0;border:1px solid #b42318;border-radius:4px;background:#fff4f2;color:#7a271a;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.5 monospace;box-shadow:0 3px 16px #0002;';
        document.body.append(panel);
      }
      panel.textContent = `Build failed — showing the last working version.\n\n${state.error}\n\nSave the corrected file to rebuild automatically.`;
    } else {
      panel?.remove();
      panel = undefined;
      if (version !== undefined && version !== state.version) location.reload();
    }
    version = state.version;
  };
})();
