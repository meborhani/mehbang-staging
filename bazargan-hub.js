(() => {
  const overlayId = 'bazarganOverlay';
  const open = () => {
    let overlay = document.getElementById(overlayId);
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = overlayId;
      overlay.innerHTML = '<iframe title="بازرگان" src="games/bazargan/index.html"></iframe><button type="button" aria-label="بستن">×</button>';
      document.body.appendChild(overlay);
      overlay.querySelector('button').addEventListener('click', () => overlay.remove());
    }
    overlay.hidden = false;
  };
  const install = () => {
    const grid = document.querySelector('#hub .v3-mg');
    if (!grid || grid.querySelector('[data-bazargan]')) return;
    const tile = document.createElement('button');
    tile.className = 'v3-g v3-bazargan-tile';
    tile.dataset.bazargan = '1';
    tile.setAttribute('aria-label', 'بازرگان');
    tile.innerHTML = '<img class="bazargan-art" src="hub-assets/bazargan.webp" alt="" draggable="false"><span class="bazargan-meta"><img class="bazargan-mark" src="hub-assets/bazargan-mark.svg" alt=""><strong>بازرگان</strong><small>BAZARGAN</small></span>';
    grid.appendChild(tile);
  };
  document.addEventListener('click', event => { if (event.target.closest('[data-bazargan]')) { event.preventDefault(); open(); } });
  new MutationObserver(install).observe(document.body, { childList: true, subtree: true });
  install();
})();
