import { styles, type Icon } from "../catalog";
import { asset, imageAlt } from "../icon-pages";
import { GalleryControls } from "./gallery-controls";

import { LiquidGradient } from "../components/liquid-gradient";

export function Gallery({ icon }: { icon: Icon }) {
  return (
    <>
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        style={{ position: "absolute" }}
      >
        <defs>
          <symbol id="hi-left" viewBox="0 0 24 24">
            <path
              d="M15 6C15 6 9.00001 10.4189 9 12C8.99999 13.5812 15 18 15 18"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </symbol>
          <symbol id="hi-right" viewBox="0 0 24 24">
            <path
              d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </symbol>
          <symbol id="hi-down" viewBox="0 0 24 24">
            <path
              d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </symbol>
          <symbol id="hi-download" viewBox="0 0 24 24">
            <path
              d="M2.99969 17.0002C2.99969 17.9302 2.99969 18.3952 3.10192 18.7767C3.37932 19.8119 4.18796 20.6206 5.22324 20.898C5.60474 21.0002 6.06972 21.0002 6.99969 21.0002L16.9997 21.0002C17.9297 21.0002 18.3947 21.0002 18.7762 20.898C19.8114 20.6206 20.6201 19.8119 20.8975 18.7767C20.9997 18.3952 20.9997 17.9302 20.9997 17.0002"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
            <path
              d="M16.4998 11.5002C16.4998 11.5002 13.1856 16.0002 11.9997 16.0002C10.8139 16.0002 7.49976 11.5002 7.49976 11.5002M11.9997 15.0002V3.00016"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </symbol>
          <symbol id="hi-copy" viewBox="0 0 24 24">
            <path
              d="M7.5 14.5C7.5 11.2002 7.5 9.55025 8.52513 8.52513C9.55025 7.5 11.2002 7.5 14.5 7.5C17.7998 7.5 19.4497 7.5 20.4749 8.52513C21.5 9.55025 21.5 11.2002 21.5 14.5C21.5 17.7998 21.5 19.4497 20.4749 20.4749C19.4497 21.5 17.7998 21.5 14.5 21.5C11.2002 21.5 9.55025 21.5 8.52513 20.4749C7.5 19.4497 7.5 17.7998 7.5 14.5Z"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
            <path
              d="M7.5 16.5C6.10355 16.5 5.40533 16.5 4.84402 16.3036C3.83866 15.9518 3.0482 15.1613 2.69641 14.156C2.5 13.5947 2.5 12.8964 2.5 11.5V9.5C2.5 6.20017 2.5 4.55025 3.52513 3.52513C4.55025 2.5 6.20017 2.5 9.5 2.5H11.5C12.8964 2.5 13.5947 2.5 14.156 2.69641C15.1613 3.0482 15.9518 3.83866 16.3036 4.84402C16.5 5.40533 16.5 6.10355 16.5 7.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </symbol>
          <symbol id="hi-cli" viewBox="0 0 24 24">
            <path
              d="M14 4H10C6.22876 4 4.34315 4 3.17157 5.17157C2 6.34315 2 8.22876 2 12C2 15.7712 2 17.6569 3.17157 18.8284C4.34315 20 6.22876 20 10 20H14C17.7712 20 19.6569 20 20.8284 18.8284C22 17.6569 22 15.7712 22 12C22 8.22876 22 6.34315 20.8284 5.17157C19.6569 4 17.7712 4 14 4Z"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
            <path
              d="M7 9L8.83981 10.5858C9.61327 11.2525 10 11.5858 10 12C10 12.4142 9.61327 12.7475 8.83981 13.4142L7 15"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
            <path
              d="M13 16H17"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </symbol>
          <symbol id="hi-search" viewBox="0 0 24 24">
            <path
              d="M17 17L21 21"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
            <path
              d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </symbol>
          <symbol id="hi-close" viewBox="0 0 24 24">
            <path
              d="M18.9991 19L5 5.00098"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
            <path
              d="M19 5L5.00092 18.999"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </symbol>
          <symbol id="hi-check" viewBox="0 0 24 24">
            <path
              d="M5 14L8.5 17.5L19 6.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </symbol>
          <symbol id="hi-copied" viewBox="0 0 24 24">
            <path
              d="m2 12 4 4L16 6m-5 9 2 2L23 7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </symbol>
        </defs>
      </svg>
      <main id="iconGallery">
        <header>
          <div className="logo" aria-hidden="true">
            ✳
          </div>
          <a className="brand-name" href="/">UI Icons</a>
        </header>
        <section
          className="stage"
          id="stage"
          tabIndex={0}
          aria-label="Icon carousel. Use the left and right arrow keys."
        >
          <svg
            className="tracks"
            viewBox="0 0 1000 500"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <clipPath id="lane">
                <rect x="370" width="260" height="500" />
              </clipPath>
            </defs>
            <path
              fill="#f1f1ef"
              clipPath="url(#lane)"
              d="M0 -158 Q500 528 1000 -158 L1000 90 Q500 830 0 90Z"
            />
            <path
              fill="none"
              stroke="#d7d7d4"
              vectorEffect="non-scaling-stroke"
              d="M0 -158 Q500 528 1000 -158 M0 90 Q500 830 1000 90"
            />
          </svg>
          <div id="orbit">
            <img
              className="initial-icon"
              width="256"
              height="256"
              src={asset(icon, styles[0])}
              alt={imageAlt(icon, styles[0])}
            />
          </div>
        </section>
        <section id="galleryGrid" className="gallery-grid" aria-label="Draggable icon gallery" hidden>
          <div className="gallery-grid-canvas" />
        </section>
        <section className="selection" aria-label="Active icon">
          <div className="name">
            <button id="prev" aria-label="Previous icon">
              <svg className="hi" aria-hidden="true" fill="none">
                <use href="#hi-left" />
              </svg>
            </button>
            <h1 id="title">{icon.name}</h1>
            <button id="next" aria-label="Next icon">
              <svg className="hi" aria-hidden="true" fill="none">
                <use href="#hi-right" />
              </svg>
            </button>
          </div>
          <div className="action-slot">
            <div className="actions" id="actions">
              <details id="downloadOptions">
                <summary aria-label="Download" title="Download">
                  <svg className="hi" aria-hidden="true" fill="none"><use href="#hi-download" /></svg>
                </summary>
                <div className="download-formats">
                  <a id="download" href={asset(icon, styles[0])} download>PNG</a>
                  <a id="downloadSvg" href={asset(icon, styles[0]).replace(/\.png$/, ".svg")} download>SVG</a>
                </div>
              </details>
              <button id="copy" aria-label="Copy PNG" title="Copy PNG">
                <svg className="hi" aria-hidden="true" fill="none">
                  <use href="#hi-copy" />
                </svg>
                <svg className="hi copy-confirmation" aria-hidden="true">
                  <use href="#hi-copied" />
                </svg>
              </button>
              <button id="cli" aria-label="shadcn CLI" title="shadcn CLI">
                <svg className="hi" aria-hidden="true" fill="none">
                  <use href="#hi-cli" />
                </svg>
              </button>
              <button id="find" aria-label="Search icons" title="Search icons">
                <svg className="hi" aria-hidden="true" fill="none">
                  <use href="#hi-search" />
                </svg>
              </button>
            </div>
            <div id="status" role="status"></div>
            <div id="inlineSearch" hidden>
              <svg className="hi" aria-hidden="true" fill="none">
                <use href="#hi-search" />
              </svg>
              <input
                id="query"
                role="combobox"
                aria-autocomplete="list"
                aria-controls="results"
                aria-expanded="false"
                aria-label="Search all icons"
                placeholder="Search icons…"
                autoComplete="off"
              />
              <button id="dismiss" aria-label="Close search">
                <svg className="hi" aria-hidden="true" fill="none">
                  <use href="#hi-close" />
                </svg>
              </button>
              <div id="suggestions">
                <div
                  id="results"
                  role="listbox"
                  aria-label="Matching icons"
                ></div>
                <small id="empty" hidden>
                  No matching icons
                </small>
              </div>
            </div>
          </div>
        </section>
        <section className="controls" aria-label="Browse icons">
          <div className="collections">
            <button id="priorGroup" aria-label="Previous collection">
              <svg className="hi" aria-hidden="true" fill="none">
                <use href="#hi-left" />
              </svg>
            </button>
            <div id="collection">
              <GalleryControls />
            </div>
            <button id="nextGroup" aria-label="Next collection">
              <svg className="hi" aria-hidden="true" fill="none">
                <use href="#hi-right" />
              </svg>
            </button>
          </div>
          <div className="style-window">
            <div id="styles" aria-label="Icon styles"></div>
          </div>
        </section>
        <div className="gallery-footer">
          <nav className="project-links" aria-label="Project links">
            <a href="https://github.com/ui-layouts/3d-icons" aria-label="UI Icons on GitHub" className="github-link">
              <LiquidGradient />
              <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.57.1.78-.25.78-.55v-2.14c-3.18.69-3.85-1.35-3.85-1.35-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.54-.29-5.22-1.27-5.22-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a11 11 0 0 1 5.75 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.58.24 2.75.12 3.04.74.8 1.18 1.83 1.18 3.08 0 4.42-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.13v3.15c0 .3.21.66.79.55A11.5 11.5 0 0 0 12 .7Z"/></svg>
            </a>
            <a className="pro-link" href="https://pro.ui-layouts.com/blocks" aria-label="Explore UI Layouts Pro">
              <em>Pro<sup>+</sup></em>
            </a>
          </nav>
          <div className="gallery-views" role="group" aria-label="Gallery view">
            <button id="curveView" type="button" aria-pressed="true">Curve</button>
            <button id="gridView" type="button" aria-pressed="false">Drag</button>
          </div>
        </div>
      </main>
      <dialog id="cliDialog">
        <form method="dialog">
          <h2>shadcn CLI</h2>
          <button aria-label="Close CLI">
            <svg className="hi" aria-hidden="true" fill="none">
              <use href="#hi-close" />
            </svg>
          </button>
        </form>
        <p>Search the registry</p>
        <code id="searchCommand"></code>
        <button id="copySearch">Copy search</button>
        <p id="cliInfo"></p>
        <code id="command"></code>
        <button id="copyCommand">Copy install</button>
      </dialog>
    </>
  );
}
