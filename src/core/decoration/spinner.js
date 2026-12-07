const OVERLAY_ID = "em-loading-overlay";

// A slow data service looks like a broken map: after a while the loading overlay says that it is still waiting.
export const SLOW_AFTER_MS = 8000;
export const SLOW_LABEL = "Still loading, waiting for the server to respond…";

function createOverlay(wrapper, id) {
    if (!wrapper) return null;

    let overlay = wrapper.querySelector(`#${id}`);
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.id = id;
    overlay.classList.add("is-hidden");
    overlay.setAttribute("aria-hidden", "true");

    overlay.innerHTML = `
        <div class="em-spinner-stack" role="status" aria-live="polite">
            <div class="em-loading-spinner" aria-hidden="true"></div>
            <div class="em-loading-label">Loading…</div>
        </div>
    `;

    wrapper.appendChild(overlay);
    return overlay;
}

// each cause of waiting has its own overlay, so that one finishing does not hide another
export function showSpinner(wrapper, label = "Loading…", id = OVERLAY_ID) {
    const overlay = createOverlay(wrapper, id);
    if (!overlay) return;

    const lbl = overlay.querySelector(".em-loading-label");
    // the main overlay is shown again for each request: the wait counts from the first of them
    if (lbl) lbl.textContent = overlay._emSlow ? SLOW_LABEL : label;
    if (id === OVERLAY_ID && !overlay._emSlow && !overlay._emSlowTimer) {
        overlay._emSlowTimer = setTimeout(() => {
            overlay._emSlowTimer = undefined;
            overlay._emSlow = true;
            if (lbl) lbl.textContent = SLOW_LABEL;
        }, SLOW_AFTER_MS);
    }

    overlay.classList.remove("is-hidden");
    overlay.setAttribute("aria-hidden", "false");
}

export function hideSpinner(wrapper, id = OVERLAY_ID) {
    if (!wrapper) return;

    const overlay = wrapper.querySelector(`#${id}`);
    if (!overlay) return;

    clearTimeout(overlay._emSlowTimer);
    overlay._emSlowTimer = undefined;
    overlay._emSlow = false;

    overlay.classList.add("is-hidden");
    overlay.setAttribute("aria-hidden", "true");
}
