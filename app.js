
const nav = document.querySelector(".site-nav");
const menu = document.querySelector(".fullscreen-menu");
const menuButton = document.querySelector(".nav-toggle");
const closeButton = document.querySelector(".menu-close");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const heroVideos = [...document.querySelectorAll(".home-hero-video")];
document.body.classList.add(reduceMotion ? "motion-reduced" : "motion-ready");

const playVideo = (video) => video?.play?.().catch(() => {});

if (heroVideos.length) {
  heroVideos[0].classList.add("is-active");
  playVideo(heroVideos[0]);
  if (!reduceMotion && heroVideos.length > 1) {
    let activeHeroVideo = 0;
    setInterval(() => {
      heroVideos[activeHeroVideo].classList.remove("is-active");
      activeHeroVideo = (activeHeroVideo + 1) % heroVideos.length;
      heroVideos[activeHeroVideo].classList.add("is-active");
      playVideo(heroVideos[activeHeroVideo]);
    }, 6200);
  }
}

document.querySelectorAll(".ambient-reel").forEach((reel, reelIndex) => {
  const clips = [...reel.querySelectorAll(".ambient-clip")];
  if (!clips.length) return;
  const setActiveClip = (index) => {
    clips.forEach((clip, clipIndex) => {
      const active = clipIndex === index;
      clip.classList.toggle("is-active", active);
      const video = clip.querySelector("video");
      if (active) {
        playVideo(video);
      } else {
        video?.pause?.();
      }
    });
  };
  let activeClip = Math.max(0, clips.findIndex((clip) => clip.classList.contains("is-active")));
  setActiveClip(activeClip);
  if (reduceMotion || clips.length < 2) return;
  setInterval(() => {
    activeClip = (activeClip + 1) % clips.length;
    setActiveClip(activeClip);
  }, 5200 + reelIndex * 240);
});

const closeMenu = () => {
  document.body.classList.remove("menu-open");
  menu?.setAttribute("aria-hidden", "true");
  menuButton?.setAttribute("aria-expanded", "false");
};

menuButton?.addEventListener("click", () => {
  if (!menu) {
    nav.classList.toggle("open");
    return;
  }
  const open = !document.body.classList.contains("menu-open");
  document.body.classList.toggle("menu-open", open);
  menu.setAttribute("aria-hidden", String(!open));
  menuButton.setAttribute("aria-expanded", String(open));
});
closeButton?.addEventListener("click", closeMenu);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

menu?.querySelectorAll("a[data-preview]").forEach((item) => {
  item.addEventListener("pointerenter", () => {
    menu.querySelector(".menu-preview")?.style.setProperty("--preview", `url(${item.dataset.preview})`);
  });
});

document.querySelectorAll("[data-motion-card]").forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    if (reduceMotion) return;
    const box = card.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    card.style.setProperty("--mx", `${x}px`);
    card.style.setProperty("--my", `${y}px`);
    card.style.setProperty("--ry", `${((x / box.width) - 0.5) * 5}deg`);
    card.style.setProperty("--rx", `${((0.5 - y / box.height) * 5)}deg`);
  });
  card.addEventListener("pointerleave", () => {
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  });
});

const runCount = (node) => {
  const target = Number(node.dataset.count || 0);
  if (!target || node.dataset.done) return;
  node.dataset.done = "true";
  if (reduceMotion) {
    node.textContent = String(target);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const pct = Math.min(1, (now - start) / 1200);
    node.textContent = String(Math.round(target * (1 - Math.pow(1 - pct, 3))));
    if (pct < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

const sceneTargets = (scene) => {
  const targets = [];
  if (scene.matches("[data-motion-copy], [data-motion-card], [data-motion-media]")) {
    targets.push(scene);
  }
  scene.querySelectorAll("[data-motion-copy], [data-motion-card], [data-motion-media]").forEach((target) => {
    if (target.closest("[data-motion-scene]") === scene) {
      targets.push(target);
    }
  });
  return [...new Set(targets)];
};

const activateScene = (scene) => {
  scene.classList.add("in", "motion-in");
  sceneTargets(scene).forEach((target, index) => {
    target.style.setProperty("--motion-index", String(Math.min(index, 10)));
    target.classList.add("in", "motion-in");
  });
  scene.querySelectorAll?.("[data-count]").forEach(runCount);
};

const io = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    activateScene(entry.target);
  });
}, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll("[data-motion-scene], .reveal:not([data-motion-scene])").forEach((el, index) => {
  el.style.setProperty("--motion-index", String(Math.min(index % 6, 5)));
  io.observe(el);
});

const videoIo = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const videos = entry.target.classList.contains("ambient-reel")
      ? [...entry.target.querySelectorAll(".ambient-clip.is-active video")]
      : entry.target.matches("video") ? [entry.target] : [...entry.target.querySelectorAll("video")];
    videos.forEach((video) => {
      if (entry.isIntersecting && !reduceMotion) {
        playVideo(video);
      } else if (!video.classList.contains("home-hero-video")) {
        video.pause();
      }
    });
  });
}, { threshold: 0.28 });
document.querySelectorAll("[data-video-section], .hero-film-panel span").forEach((el) => videoIo.observe(el));

document.querySelectorAll(".stay-track").forEach((track) => {
  track.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    event.preventDefault();
    track.scrollLeft += event.deltaY;
  }, { passive: false });
});

const motionScenes = [...document.querySelectorAll("[data-motion-scene]")];
const chapterLinks = [...document.querySelectorAll(".chapter-nav a[href^='#']")];
let lastScrollY = scrollY;
let scrollHeatTimer = 0;

const updateChapterNav = () => {
  if (!chapterLinks.length) return;
  let currentHref = "";
  let best = Infinity;
  chapterLinks.forEach((link) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    const rect = target.getBoundingClientRect();
    if (rect.bottom < innerHeight * 0.2 || rect.top > innerHeight * 0.78) return;
    const distance = Math.abs(rect.top + rect.height * 0.28 - innerHeight * 0.42);
    if (distance < best) {
      best = distance;
      currentHref = link.getAttribute("href");
    }
  });
  chapterLinks.forEach((link) => link.classList.toggle("is-current", link.getAttribute("href") === currentHref));
};

const updateFocusedScene = () => {
  if (!motionScenes.length) return;
  let active = null;
  let best = Infinity;
  motionScenes.forEach((scene) => {
    const rect = scene.getBoundingClientRect();
    const center = rect.top + rect.height / 2;
    const visible = rect.bottom > innerHeight * 0.08 && rect.top < innerHeight * 0.92;
    const distance = Math.abs(center - innerHeight * 0.52);
    const pan = Math.max(-30, Math.min(30, (innerHeight * 0.52 - center) * 0.048));
    scene.style.setProperty("--media-pan", `${pan.toFixed(1)}px`);
    if (visible && distance < best) {
      best = distance;
      active = scene;
    }
  });
  motionScenes.forEach((scene) => scene.classList.toggle("motion-focus", scene === active));
};

let ticking = false;
const updateMotion = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  const progress = max > 0 ? (scrollY / max) * 100 : 0;
  document.documentElement.style.setProperty("--scroll-progress", `${progress}%`);
  const delta = Math.abs(scrollY - lastScrollY);
  lastScrollY = scrollY;
  nav.classList.toggle("compact", scrollY > 24);
  if (!reduceMotion) {
    const heat = Math.min(.48, delta / 420);
    document.documentElement.style.setProperty("--scroll-heat", String(heat));
    clearTimeout(scrollHeatTimer);
    scrollHeatTimer = setTimeout(() => document.documentElement.style.setProperty("--scroll-heat", "0"), 180);
    document.querySelectorAll(".page-hero").forEach((hero) => {
      const rect = hero.getBoundingClientRect();
      const shift = Math.max(-80, Math.min(80, rect.top * -0.08));
      hero.style.setProperty("--hero-shift", `${shift}px`);
    });
  }
  updateFocusedScene();
  updateChapterNav();
  ticking = false;
};
addEventListener("scroll", () => {
  if (!ticking) {
    requestAnimationFrame(updateMotion);
    ticking = true;
  }
}, { passive: true });
addEventListener("pointermove", (event) => {
  if (reduceMotion) return;
  document.documentElement.style.setProperty("--pointer-x", `${event.clientX / innerWidth - 0.5}`);
  document.documentElement.style.setProperty("--pointer-y", `${event.clientY / innerHeight - 0.5}`);
}, { passive: true });
updateMotion();
