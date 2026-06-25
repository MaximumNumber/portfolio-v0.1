function animation() {
  if (typeof AOS !== "undefined") {
    AOS.init({
      duration: 700,
      once: true,
    });
  }
}

animation();

/* ── Page Transitions ─────────────────────────────────────────────────────── */

(function pageTransitions() {
  function getPageName(rawPath) {
    return (rawPath || "")
      .split("?")[0]
      .replace(/\.html$/, "")
      .split("/")
      .pop() || "index";
  }

  /* Exit — intercept internal, cross-page link clicks */
  document.addEventListener(
    "click",
    function (e) {
      var a = e.target.closest("a[href]");
      if (!a) return;

      var href = a.getAttribute("href") || "";

      /* Skip: new-tab, external origins, mailto/tel/data/js schemes */
      if (
        a.target === "_blank" ||
        /^(?:https?:|\/\/|mailto:|tel:|data:|javascript:)/i.test(href) ||
        href === ""
      ) return;

      /* Skip: pure hash fragment links (e.g. #contact) */
      if (href.startsWith("#")) return;

      /* Skip: same-page navigation (e.g. projects.html#top-projects while on /projects) */
      var curPage  = getPageName(window.location.pathname);
      var linkPage = getPageName(href.split("#")[0]);
      if (!linkPage || linkPage === curPage) return;

      /* Trigger exit fade, then navigate */
      e.preventDefault();
      document.body.style.opacity = "0";
      var dest = href;
      setTimeout(function () {
        window.location.href = dest;
      }, 310);
    },
    true /* capture phase — runs before any bubble listeners */
  );

  /* bfcache — restore visibility when user hits back/forward */
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) {
      document.body.style.opacity = "";
      document.body.classList.add("page-loaded");
    }
  });

  /* Entry — per-page reveal strategy, keyed on <body id="..."> */
  var bodyId = document.body.id;

  if (bodyId === "top-post") {
    /*
     * Blog post: the blog-post-container innerHTML is set synchronously
     * by utils.js (skeleton), but the browser has not yet painted it.
     * Wait one animation frame so the skeleton is visible before fading in.
     */
    requestAnimationFrame(function () {
      document.body.classList.add("page-loaded");
    });
  } else {
    /*
     * Home  (no body id)  — hero text + avatar are static HTML, visible immediately.
     * Projects             — headings are static; async cards start with skeletons.
     * Publications / Blog  — headings are static; async list starts with skeletons.
     * Reveal synchronously: the content is already rendered in the HTML, no need to wait.
     */
    document.body.classList.add("page-loaded");
  }
}());

(function cleanUrl() {
  if (!history || !history.replaceState) return;

  try {
    var url = new URL(window.location.href);

    if (url.pathname.endsWith(".html")) {
      url.pathname = url.pathname.replace(/\.html$/, "");
    }

    if (url.searchParams.has("post")) {
      var postVal = url.searchParams.get("post") || "";
      if (postVal.endsWith(".md")) {
        url.searchParams.set("post", postVal.replace(/\.md$/, ""));
      }
    }

    var newUrl =
      url.pathname +
      (url.search ? "?" + url.searchParams.toString() : "") +
      url.hash;
    history.replaceState(null, "", newUrl);
  } catch (err) {
    console.warn("cleanUrl error", err);
  }
})();

(function setActiveNav() {
  var rawPage = window.location.pathname.split("/").pop() || "";
  var page = rawPage || "index";
  if (page.endsWith(".html")) {
    page = page.slice(0, -5);
  }

  if (page === "index" || page === "") {
    var contactLink = document.querySelector('.nav-link[href="#contact"]');

    document.querySelectorAll(".nav-link").forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (href === "#contact") return;
      link.addEventListener("click", function () {
        document.querySelectorAll(".nav-link").forEach(function (l) {
          l.classList.remove("nav-active");
        });
        link.classList.add("nav-active");
      });
    });

    var contactSection = document.getElementById("contact");
    if (contactSection && contactLink) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            document.querySelectorAll(".nav-link").forEach(function (l) {
              l.classList.remove("nav-active");
            });
            contactLink.classList.add("nav-active");
          } else {
            contactLink.classList.remove("nav-active");
          }
        });
      }, { threshold: 0.15 });
      observer.observe(contactSection);
    }
  } else {
    document.querySelectorAll(".nav-link").forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (href.startsWith("#")) return;
      var linkFile =
        href.split("#")[0].split("/").pop().replace(".html", "") || "index";
      var isOnBlogPost = page === "blog-post" && linkFile === "blogs";
      if (page === linkFile || isOnBlogPost) {
        link.classList.add("nav-active");
      }
    });
  }
})();

const hamburger = document.querySelector(".hamburger");
const links = document.querySelector(".links");

hamburger.addEventListener("click", mobileMenu);

hamburger.addEventListener("keydown", function (e) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    mobileMenu();
  }
});

function mobileMenu() {
  hamburger.classList.toggle("active");
  links.classList.toggle("active");
  hamburger.setAttribute("aria-expanded", hamburger.classList.contains("active") ? "true" : "false");
}

const navLink = document.querySelectorAll(".nav-link");

navLink.forEach((n) => n.addEventListener("click", closeMenu));

function closeMenu() {
  hamburger.classList.remove("active");
  links.classList.remove("active");
  hamburger.setAttribute("aria-expanded", "false");
}

document.addEventListener("click", function (e) {
  if (!hamburger || !links) return;
  if (
    links.classList.contains("active") &&
    !hamburger.contains(e.target) &&
    !links.contains(e.target)
  ) {
    closeMenu();
  }
});

const arrowBac = document.querySelector(".arrow-bac");

if (arrowBac) {
  arrowBac.addEventListener("click", function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

const nav = document.getElementById("nav");

let prevScroll = window.pageYOffset;
window.onscroll = function () {
  let currentScroll = window.pageYOffset;

  if (currentScroll === 0 || prevScroll > currentScroll) {
    nav.style.top = "0";
  } else {
    nav.style.top = "-90px";
  }
  prevScroll = currentScroll;

  if (arrowBac) {
    if (currentScroll > 300) {
      arrowBac.classList.add("visible");
    } else {
      arrowBac.classList.remove("visible");
    }
  }
};

/* ── Reading progress bar ─────────────────────────────── */

(function readProgress() {
  var bar = document.getElementById('read-progress');
  if (!bar) return;
  function update() {
    var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    var docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    var pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    bar.style.width = pct + '%';
    bar.setAttribute('aria-valuenow', Math.round(pct));
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
}());


/* ── Typewriter effect for hero greeting + name ─────── */

(function typewriterHero() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var greetEl = document.getElementById('greeting-text');
  var nameEl  = document.querySelector('.my-name');
  if (!greetEl || !nameEl) return;

  var greetText = greetEl.textContent.trim();
  var nameText  = nameEl.textContent.trim();

  /* Reserve the exact height of .my-name before clearing so the layout
     does not jump when the large text has not yet been typed in.       */
  var reservedHeight = nameEl.offsetHeight;
  nameEl.style.minHeight = reservedHeight + 'px';

  /* Clear both elements */
  greetEl.textContent = '';
  nameEl.textContent  = '';

  /* ── Greeting cursor ── */
  var greetCursor = document.createElement('span');
  greetCursor.className = 'typewriter-cursor';
  greetCursor.setAttribute('aria-hidden', 'true');
  greetEl.appendChild(greetCursor);

  var i     = 0;
  var delay = 820;
  var speed = 48;

  setTimeout(function () {
    var greetInterval = setInterval(function () {
      if (i < greetText.length) {
        greetCursor.before(document.createTextNode(greetText[i]));
        i++;
      } else {
        clearInterval(greetInterval);

        /* ── Fade out greeting cursor, then start typing name ── */
        greetCursor.style.animation = 'tw-cursor-out 0.4s ease forwards';
        setTimeout(function () {
          if (greetCursor.parentElement) greetCursor.parentElement.removeChild(greetCursor);

          var nameCursor = document.createElement('span');
          nameCursor.className = 'typewriter-cursor typewriter-cursor--name';
          nameCursor.setAttribute('aria-hidden', 'true');
          nameEl.appendChild(nameCursor);

          var j         = 0;
          var nameSpeed = 55;

          var nameInterval = setInterval(function () {
            if (j < nameText.length) {
              nameCursor.before(document.createTextNode(nameText[j]));
              j++;
              /* Drop the reserved min-height as soon as the first character
                 appears — the real content now provides the height.        */
              if (j === 1) nameEl.style.minHeight = '';
            } else {
              clearInterval(nameInterval);
              nameEl.style.minHeight = '';

              /* Fade name cursor out after a pause */
              setTimeout(function () {
                nameCursor.style.animation = 'tw-cursor-out 0.5s ease forwards';
                setTimeout(function () {
                  if (nameCursor.parentElement) nameCursor.parentElement.removeChild(nameCursor);
                }, 500);
              }, 2200);
            }
          }, nameSpeed);
        }, 450);
      }
    }, speed);
  }, delay);
}());


var copyEmail = document.querySelector(".copy-email");
if (copyEmail) {
  copyEmail.addEventListener("click", function () {
    navigator.clipboard.writeText("mohammed.khalil.mah@gmail.com").then(function () {
      var tip = document.createElement("span");
      tip.className = "copy-email-tip";
      tip.textContent = "Copied!";
      copyEmail.appendChild(tip);
      setTimeout(function () {
        tip.style.opacity = "0";
        setTimeout(function () {
          if (tip.parentElement) tip.parentElement.removeChild(tip);
        }, 400);
      }, 1200);
    });
  });
}
