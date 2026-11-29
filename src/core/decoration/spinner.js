const OVERLAY_ID = "em-loading-overlay";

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
    if (lbl) lbl.textContent = label;

    overlay.classList.remove("is-hidden");
    overlay.setAttribute("aria-hidden", "false");
}

export function hideSpinner(wrapper, id = OVERLAY_ID) {
    if (!wrapper) return;

    const overlay = wrapper.querySelector(`#${id}`);
    if (!overlay) return;

    overlay.classList.add("is-hidden");
    overlay.setAttribute("aria-hidden", "true");
}
