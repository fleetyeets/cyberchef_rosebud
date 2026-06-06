/**
 * Waiter to handle the mobile interface.
 *
 * On narrow viewports CyberChef's three-column Split.js layout is collapsed
 * into a single full-screen pane at a time (Operations / Recipe / Input /
 * Output), navigated by a bottom tab bar. All the visibility logic lives in
 * CSS, keyed off `body[data-mobile-pane]` and `body.mobile`; this waiter just
 * maintains that state and wires up the nav and floating bake button.
 *
 * @author Rosebud
 * @license Apache-2.0
 */

/**
 * Waiter to handle events related to the mobile interface.
 */
class MobileWaiter {

    /**
     * MobileWaiter constructor.
     *
     * @param {App} app - The main view object for CyberChef.
     * @param {Manager} manager - The CyberChef event manager.
     */
    constructor(app, manager) {
        this.app = app;
        this.manager = manager;

        // The breakpoint below which the mobile interface is used. Kept in
        // sync with the max-width in _mobile.css.
        this.mediaQuery = window.matchMedia("(max-width: 768px)");

        this.panes = ["operations", "recipe", "input", "output"];
        this.activePane = "input";
    }

    /**
     * Sets up the mobile interface: binds the nav, the floating bake button,
     * and reacts to the viewport crossing the mobile breakpoint.
     */
    setup() {
        // Bottom-nav buttons switch the visible pane.
        document.querySelectorAll("#mobile-nav .mobile-nav-btn").forEach(btn => {
            btn.addEventListener("click", this.navClick.bind(this));
        });

        // Floating bake button proxies the real Bake button.
        const mobileBake = document.getElementById("mobile-bake");
        if (mobileBake) {
            mobileBake.addEventListener("click", () => {
                document.getElementById("bake").click();
            });
        }

        // Mirror the desktop "stale output" indicator onto the floating bake
        // button so users know a re-bake is needed.
        const staleIndicator = document.getElementById("stale-indicator");
        if (staleIndicator) {
            const observer = new MutationObserver(() => {
                const stale = !staleIndicator.classList.contains("hidden");
                document.body.classList.toggle("mobile-output-stale", stale);
            });
            observer.observe(staleIndicator, {attributes: true, attributeFilter: ["class"]});
        }

        // React to viewport changes and apply the initial state.
        this.mediaQuery.addEventListener("change", this.handleViewportChange.bind(this));
        this.handleViewportChange(this.mediaQuery);
    }

    /**
     * Enables or disables the mobile interface when the viewport crosses the
     * breakpoint.
     *
     * @param {MediaQueryList|MediaQueryListEvent} mq
     */
    handleViewportChange(mq) {
        if (mq.matches) {
            document.body.classList.add("mobile");
            this.switchPane(this.activePane);
        } else {
            document.body.classList.remove("mobile");
            document.body.removeAttribute("data-mobile-pane");
            // Restore the desktop split layout, which Split.js sizes via inline
            // styles that our mobile CSS had been overriding.
            this.app.adjustComponentSizes();
        }
    }

    /**
     * Handler for a bottom-nav button click.
     *
     * @param {Event} e
     */
    navClick(e) {
        const btn = e.currentTarget;
        const pane = btn.getAttribute("data-mobile-pane");
        if (pane) this.switchPane(pane);
    }

    /**
     * Shows the given pane and hides the others.
     *
     * @param {string} pane - One of "operations", "recipe", "input", "output".
     */
    switchPane(pane) {
        if (!this.panes.includes(pane)) return;
        this.activePane = pane;

        document.body.setAttribute("data-mobile-pane", pane);

        // Update the active state of the nav buttons.
        document.querySelectorAll("#mobile-nav .mobile-nav-btn").forEach(btn => {
            btn.classList.toggle("active", btn.getAttribute("data-mobile-pane") === pane);
        });

        // The CodeMirror editors and tab bars are sized lazily; nudge them now
        // that their pane is visible so they fill the available space.
        this.app.adjustComponentSizes();
        window.dispatchEvent(new Event("resize"));
    }

}

export default MobileWaiter;
