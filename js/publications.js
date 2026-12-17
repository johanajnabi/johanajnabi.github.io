/* =========================
   PUBLICATION RECORD JS
   Enhances the full publication record ("#publications" or
   "#publication-record") with detail toggles, a "Cite" panel per
   paper, and filter/sort controls.
   Loaded on the Publications page.
========================= */

document.addEventListener("DOMContentLoaded", () => {
  const publicationsSection = document.getElementById("publications")
    || document.getElementById("publication-record");

  if (!publicationsSection) return;

  const groupsContainer = publicationsSection.querySelector(".pub-groups") || publicationsSection;
  const publicationGroups = [...groupsContainer.querySelectorAll(".pub-year-group")]
    .map((group, originalIndex) => {
      const heading = group.querySelector("h3");
      const year = Number.parseInt(heading?.textContent?.trim() || "0", 10) || 0;
      const items = [...group.querySelectorAll(".pub")].map((pub) => ({
        element: pub,
        type: pub.dataset.type
          ? (pub.dataset.type === "preprint" ? "preprint" : "peer")
          : (/biorxiv|preprint/i.test(pub.textContent) ? "preprint" : "peer")
      }));

      return {
        element: group,
        year,
        originalIndex,
        items
      };
    });

  if (!publicationGroups.length) return;

  let currentType = "all";
  let sortOrder = "desc";

  const makeIcon = (className, pathData) => {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const iconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");

    icon.setAttribute("class", className);
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("focusable", "false");
    iconPath.setAttribute("d", pathData);
    icon.appendChild(iconPath);
    return icon;
  };

  /* Brief "Copied" feedback on a button, then its old label back. */
  const flashLabel = (button, text) => {
    const original = button.dataset.label || button.textContent;

    button.dataset.label = original;
    button.textContent = text;
    window.setTimeout(() => {
      button.textContent = original;
    }, 1800);
  };

  const copyText = async (text, button) => {
    try {
      await navigator.clipboard.writeText(text);
      flashLabel(button, "Copied");
    } catch (error) {
      flashLabel(button, "Copy failed");
    }
  };

  /* =========================
     PUBLICATION DETAIL TOGGLES
  ========================= */

  const enhancePublicationDetails = () => {
    publicationGroups.forEach(({ items }) => {
      items.forEach(({ element }, index) => {
        const details = [...element.children].find((child) => child.classList.contains("pub-expanded"));

        if (!details || details.classList.contains("pub-details")) return;

        const actions = document.createElement("div");
        const toggle = document.createElement("button");
        const detailsId = `pub-details-${index}-${Math.abs(details.textContent.length)}`;

        details.classList.add("pub-details");
        details.id = detailsId;
        details.style.display = "none";

        const label = document.createElement("span");
        const icon = makeIcon("pub-toggle__icon", "M6 9l6 6 6-6");

        label.className = "pub-toggle__label";
        label.textContent = "Show details";

        toggle.type = "button";
        toggle.className = "pub-toggle";
        toggle.setAttribute("aria-controls", detailsId);
        toggle.setAttribute("aria-expanded", "false");
        toggle.appendChild(label);
        toggle.appendChild(icon);

        toggle.addEventListener("click", () => {
          const isOpen = details.style.display === "block";

          details.style.display = isOpen ? "none" : "block";
          label.textContent = isOpen ? "Show details" : "Hide details";
          toggle.setAttribute("aria-expanded", String(!isOpen));
        });

        actions.className = "pub-actions";
        actions.appendChild(toggle);

        const cite = element.querySelector(".pub-cite");

        if (cite) {
          actions.appendChild(buildCiteButton(cite, `pub-cite-${index}-${detailsId}`));
        }

        element.insertBefore(actions, cite || details);
      });
    });
  };

  /* =========================
     CITE PANEL
     The reference and BibTeX are in the page (_includes/publications/
     cite.html); this adds the button that shows them and the copy and
     download buttons.
  ========================= */

  const buildCiteButton = (cite, citeId) => {
    const button = document.createElement("button");
    const reference = cite.querySelector(".pub-cite__text");
    const template = cite.querySelector(".pub-cite__bibtex");
    const bibtex = (template?.content?.textContent || template?.textContent || "").trim();
    const fileName = `${(bibtex.match(/^@\w+\{([^,]+),/) || [])[1] || "citation"}.bib`;
    const tools = document.createElement("div");

    cite.id = citeId;
    button.type = "button";
    button.className = "pub-toggle pub-toggle--cite";
    button.setAttribute("aria-controls", citeId);
    button.setAttribute("aria-expanded", "false");
    button.appendChild(document.createTextNode("Cite"));
    button.appendChild(makeIcon("pub-toggle__icon", "M6 9l6 6 6-6"));

    button.addEventListener("click", () => {
      const isOpen = !cite.hidden;

      cite.hidden = isOpen;
      button.setAttribute("aria-expanded", String(!isOpen));
    });

    tools.className = "pub-cite__tools";

    [
      ["Copy reference", (btn) => copyText(reference.textContent.replace(/\s+/g, " ").trim(), btn)],
      ["Copy BibTeX", (btn) => copyText(bibtex, btn)],
      ["Download .bib", () => {
        const link = document.createElement("a");
        const url = URL.createObjectURL(new Blob([`${bibtex}\n`], { type: "application/x-bibtex" }));

        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }]
    ].forEach(([text, action]) => {
      const tool = document.createElement("button");

      tool.type = "button";
      tool.textContent = text;
      tool.addEventListener("click", () => action(tool));
      tools.appendChild(tool);
    });

    cite.appendChild(tools);
    return button;
  };

  /* =========================
     FILTER + SORT CONTROLS
  ========================= */

  const insertPublicationControls = () => {
    if (publicationsSection.querySelector(".pub-controls")) return;

    const controls = document.createElement("div");
    const filterWrap = document.createElement("div");
    const sortWrap = document.createElement("div");
    const sortLabel = document.createElement("span");
    const sortButton = document.createElement("button");
    const anchor = publicationsSection.querySelector(".publication-record-intro")
      || publicationsSection.querySelector("h2");

    controls.className = "pub-controls";
    sortLabel.textContent = "Sort:";

    [
      ["all", "All"],
      ["peer", "Peer-reviewed"],
      ["preprint", "Preprints"]
    ].forEach(([type, label]) => {
      const button = document.createElement("button");

      button.type = "button";
      button.className = "type-btn";
      button.dataset.type = type;
      button.textContent = label;

      button.addEventListener("click", () => {
        currentType = type;
        updatePublicationState();
      });

      filterWrap.appendChild(button);
    });

    sortButton.type = "button";
    sortButton.id = "sort-toggle";
    sortButton.addEventListener("click", () => {
      sortOrder = sortOrder === "desc" ? "asc" : "desc";
      updatePublicationState();
    });

    sortWrap.appendChild(sortLabel);
    sortWrap.appendChild(sortButton);
    controls.appendChild(filterWrap);
    controls.appendChild(sortWrap);

    anchor?.insertAdjacentElement("afterend", controls);
  };

  /* =========================
     FILTER STATE
  ========================= */

  const updatePublicationState = () => {
    const filterButtons = publicationsSection.querySelectorAll(".type-btn");
    const sortButton = publicationsSection.querySelector("#sort-toggle");
    const sortedGroups = [...publicationGroups].sort((a, b) => {
      if (a.year === b.year) {
        return a.originalIndex - b.originalIndex;
      }

      return sortOrder === "desc" ? b.year - a.year : a.year - b.year;
    });

    sortedGroups.forEach(({ element }) => {
      groupsContainer.appendChild(element);
    });

    publicationGroups.forEach(({ element, items }) => {
      let visibleCount = 0;

      items.forEach(({ element: pub, type }) => {
        const isVisible = currentType === "all" || currentType === type;

        pub.style.display = isVisible ? "block" : "none";
        visibleCount += isVisible ? 1 : 0;
      });

      element.style.display = visibleCount ? "" : "none";
    });

    filterButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.type === currentType);
    });

    if (sortButton) {
      sortButton.textContent = sortOrder === "desc" ? "Newest first" : "Oldest first";
    }
  };

  enhancePublicationDetails();
  insertPublicationControls();
  updatePublicationState();
});
