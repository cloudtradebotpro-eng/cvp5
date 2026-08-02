// src/js/drag-fix.js
// Additive drag lifecycle fix for Chess Vision Pro
// - Keeps an activeDrag state
// - Uses window-level pointer listeners for consistent pointerup handling
// - Calls into your existing functions when available: getSquareFromEvent, isLegalDrop, snapBack, commitMove
// IMPORTANT: adjust `PIECE_SELECTOR` to match your piece element class/selector if different.

(function () {
  const PIECE_SELECTOR = '.piece'; // <-- change this if your piece elements use another class/selector
  const DRAG_LAYER_ID = 'layer-8-drag';
  let activeDrag = null;

  // Utility: find board root to attach pointerdown (prefer the board wrapper)
  function findBoardWrapper() {
    return document.getElementById('board-wrapper') || document.querySelector('#board') || document.body;
  }

  // Start drag: call from existing pointerdown or let this module handle pointerdown globally
  function startDrag(e) {
    // Only primary button or touch/pen
    if (e.button && e.button !== 0) return;
    const piece = e.target.closest(PIECE_SELECTOR);
    if (!piece) return;

    // Avoid starting another drag if one is already active
    if (activeDrag) {
      // if another drag is active, ignore or cancel previous
      cleanupAfterDrag(); // guard: should not normally happen
    }

    activeDrag = {
      el: piece,
      pointerId: e.pointerId,
      startParent: piece.parentNode,
      startNextSibling: piece.nextSibling,
      startTransform: piece.style.transform || '',
      startRect: piece.getBoundingClientRect()
    };

    // Best-effort setPointerCapture on the origin element
    try {
      piece.setPointerCapture && piece.setPointerCapture(e.pointerId);
    } catch (err) {
      // ignore; some browsers may throw if capture isn't possible
    }

    // Reparent to drag layer if present (safe even if absent)
    const dragLayer = document.getElementById(DRAG_LAYER_ID);
    if (dragLayer) {
      // Keep dragLayer pointer-events as-is (we use global listeners).
      dragLayer.appendChild(piece);
    }

    // Make piece absolute so it visually stays where it is and follows pointer
    const r = activeDrag.startRect;
    piece.style.position = 'absolute';
    piece.style.left = `${r.left + window.scrollX}px`;
    piece.style.top = `${r.top + window.scrollY}px`;
    piece.style.transform = 'translate(0,0)';
    piece.style.zIndex = 9999;

    // Add global listeners; they reference activeDrag
    window.addEventListener('pointermove', onGlobalPointerMove, { passive: false });
    window.addEventListener('pointerup', onGlobalPointerUp, { passive: false });
    window.addEventListener('pointercancel', onGlobalPointerCancel, { passive: false });

    // Prevent default to avoid text selection or other side effects
    e.preventDefault();
  }

  function onGlobalPointerMove(e) {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    e.preventDefault();
    const piece = activeDrag.el;
    if (!piece) return;

    const offsetX = piece.offsetWidth / 2;
    const offsetY = piece.offsetHeight / 2;
    piece.style.left = `${e.clientX - offsetX + window.scrollX}px`;
    piece.style.top  = `${e.clientY - offsetY + window.scrollY}px`;

    // Optional: custom hover highlight using your getSquareFromEvent
    // try { const sq = (typeof getSquareFromEvent === 'function') ? getSquareFromEvent(e, true) : null; highlightSquare(sq); } catch(_) {}
  }

  function onGlobalPointerUp(e) {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;

    const piece = activeDrag.el;
    // Determine destination square using existing utility if available
    let destSquare = null;
    try {
      if (typeof getSquareFromEvent === 'function') destSquare = getSquareFromEvent(e, true);
      else {
        // fallback: try to find a square element under the pointer
        const el = document.elementFromPoint(e.clientX, e.clientY);
        destSquare = el && el.closest && el.closest('.square') ? el.closest('.square') : null;
      }
    } catch (err) {
      destSquare = null;
    }

    // Determine legality using your engine hook if available
    let legal = true;
    try {
      if (typeof isLegalDrop === 'function') legal = !!isLegalDrop(piece, destSquare);
      else legal = !!destSquare; // fallback: treat any on-board square as legal
    } catch (err) {
      legal = false;
    }

    if (!destSquare || !legal) {
      // Snap back: prefer your snapBack(piece, dragState) implementation if present
      if (typeof snapBack === 'function') {
        try { snapBack(piece, activeDrag); } catch (err) { defaultSnapBack(piece, activeDrag); }
      } else {
        defaultSnapBack(piece, activeDrag);
      }
    } else {
      // Commit the move using your commitMove function if present
      if (typeof commitMove === 'function') {
        try { commitMove(piece, destSquare); } catch (err) { defaultCommitMove(piece, destSquare); }
      } else {
        defaultCommitMove(piece, destSquare);
      }
    }

    cleanupAfterDrag();
  }

  function onGlobalPointerCancel(e) {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    if (activeDrag && activeDrag.el) {
      if (typeof snapBack === 'function') {
        try { snapBack(activeDrag.el, activeDrag); } catch (err) { defaultSnapBack(activeDrag.el, activeDrag); }
      } else {
        defaultSnapBack(activeDrag.el, activeDrag);
      }
    }
    cleanupAfterDrag();
  }

  function cleanupAfterDrag() {
    if (!activeDrag) return;
    try {
      activeDrag.el && activeDrag.el.releasePointerCapture && activeDrag.el.releasePointerCapture(activeDrag.pointerId);
    } catch (err) { /* ignore */ }

    window.removeEventListener('pointermove', onGlobalPointerMove);
    window.removeEventListener('pointerup', onGlobalPointerUp);
    window.removeEventListener('pointercancel', onGlobalPointerCancel);

    // restore zIndex if needed
    if (activeDrag.el) activeDrag.el.style.zIndex = '';

    activeDrag = null;
  }

  // Default implementations used as fallbacks. If your app already provides snapBack/commitMove,
  // those will be used instead.
  function defaultSnapBack(piece, dragState) {
    if (!piece) return;
    piece.style.transition = 'left 180ms ease, top 180ms ease, transform 180ms ease';
    if (dragState && dragState.startParent) {
      if (dragState.startNextSibling) dragState.startParent.insertBefore(piece, dragState.startNextSibling);
      else dragState.startParent.appendChild(piece);
    }
    // restore natural positioning
    piece.style.left = '';
    piece.style.top = '';
    piece.style.position = '';
    piece.style.transform = dragState ? (dragState.startTransform || '') : '';
    setTimeout(() => { piece.style.transition = ''; }, 260);
  }

  function defaultCommitMove(piece, destSquare) {
    if (!piece || !destSquare) return;
    // If destSquare is a DOM element append the piece; if it's a coordinate object, try to find square
    if (destSquare.appendChild) destSquare.appendChild(piece);
    // remove inline positioning so piece fits the square layout
    piece.style.left = '';
    piece.style.top = '';
    piece.style.position = '';
    piece.style.transform = '';
  }

  // Attach the module's pointerdown handler to board wrapper (non-destructive)
  function attachHandler() {
    const board = findBoardWrapper();
    if (!board) return;
    board.addEventListener('pointerdown', startDrag, { passive: false });
    console.log('[drag-fix] drag-fix module attached to', board);
  }

  // Auto-initialize after DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachHandler);
  } else {
    attachHandler();
  }

  // For debugging/testing: provide a way to disable/enable module
  window.__chess_drag_fix = {
    enable: attachHandler,
    disable: () => {
      const board = findBoardWrapper();
      if (board) board.removeEventListener('pointerdown', startDrag);
    }
  };
})();
