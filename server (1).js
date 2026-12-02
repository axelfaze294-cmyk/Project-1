// Eventify landing page API (REST, JSON).
// Run:  node api/server.js      (needs Node 18 or newer, no packages to install)
// Try:  http://localhost:3000/api/landing
//
// The sample events come from js/data.js, the same file the website uses,
// so the API and the website always agree.

const http = require("http");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const PORT = process.env.PORT || 3000;
const API_VERSION = "1.0.0";

/* ---------- Data ---------- */

// js/data.js declares `const initialEvents = [...]` for the browser.
// Run it in an isolated context and read the array back out.
function loadEvents() {
  const file = path.join(__dirname, "..", "js", "data.js");
  const code = fs.readFileSync(file, "utf8");
  return vm.runInNewContext(`${code}\ninitialEvents`, {});
}

const events = loadEvents();

/* ---------- Helpers (same rules as the website) ---------- */

function todayISO() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function priceLabel(price) {
  return price === 0 ? "Free" : `৳${price.toLocaleString("en-US")}`;
}

// This demo API keeps no registrations, so every ticket is still available.
function ticketsLeft(event) {
  return event.capacity;
}

function availability(event) {
  const left = ticketsLeft(event);
  if (left <= 0) return "sold-out";
  if (left <= Math.max(5, Math.ceil(event.capacity * 0.1))) return "few-left";
  return "available";
}

function toEventSummary(event) {
  return {
    id: event.id,
    title: event.title,
    category: event.category,
    date: event.date,
    location: event.location,
    price: event.price,
    priceLabel: priceLabel(event.price),
    image: event.image,
    description: event.description,
    capacity: event.capacity,
    ticketsLeft: ticketsLeft(event),
    availability: availability(event),
    links: {
      details: `event-details.html?id=${event.id}`,
      register: `register.html?id=${event.id}`
    }
  };
}

function sortByDate(list) {
  return [...list].sort((a, b) => String(a.date).localeCompare(String(b.date)) || a.id - b.id);
}

/* ---------- The landing page response ---------- */

function buildLanding(featuredCount) {
  const today = todayISO();
  const upcoming = events.filter((event) => String(event.date) >= today);
  // Same fallback as the website: if nothing is upcoming, show all events.
  const featured = sortByDate(upcoming.length ? upcoming : events).slice(0, featuredCount);

  const categoryCounts = {};
  events.forEach((event) => {
    categoryCounts[event.category] = (categoryCounts[event.category] || 0) + 1;
  });

  return {
    site: {
      name: "Eventify",
      tagline: "Event discovery, registration, and management"
    },
    navigation: [
      { label: "Home", href: "index.html" },
      { label: "Events", href: "events.html" },
      { label: "About", href: "#about" },
      { label: "Contact", href: "#contact" },
      { label: "My Ticket", href: "ticket.html" },
      { label: "Organizer Dashboard", href: "dashboard.html", style: "button" }
    ],
    hero: {
      title: "Find events you'll love. Manage the ones you host.",
      subtitle: "Browse upcoming events, register in seconds, or create and manage your own as an organizer.",
      search: {
        action: "events.html",
        method: "GET",
        queryParameter: "q",
        placeholder: "Search by event title or location",
        buttonLabel: "Search Events"
      }
    },
    stats: {
      totalEvents: events.length,
      upcomingEvents: upcoming.length,
      freeEvents: events.filter((event) => event.price === 0).length,
      categories: Object.keys(categoryCounts).sort().map((name) => ({ name, count: categoryCounts[name] }))
    },
    featuredEvents: {
      heading: "Featured Events",
      viewAll: { label: "View all events", href: "events.html" },
      count: featured.length,
      items: featured.map(toEventSummary)
    },
    about: {
      heading: "About Eventify",
      text: "Eventify is a simple platform that connects people with events. Attendees can search, filter, and register. Organizers can create events, update details, and see who has signed up.",
      points: [
        { audience: "For attendees", text: "browse, search, and register for events." },
        { audience: "For organizers", text: "create, edit, and delete events." },
        { audience: "Demo project", text: "sample data only, no real payments or emails." }
      ]
    },
    contact: {
      heading: "Contact",
      message: "Questions about Eventify?",
      email: "hello@eventify.example"
    },
    footer: {
      copyright: `© ${new Date().getFullYear()} Eventify. A front-end demo project.`,
      links: [
        { label: "Home", href: "index.html" },
        { label: "Events", href: "events.html" },
        { label: "Dashboard", href: "dashboard.html" }
      ]
    }
  };
}

/* ---------- HTTP plumbing ---------- */

function send(res, status, body) {
  const json = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(json),
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-store"
  });
  res.end(json);
}

function ok(res, data) {
  send(res, 200, { success: true, data, meta: { generatedAt: new Date().toISOString(), version: API_VERSION } });
}

function fail(res, status, code, message) {
  send(res, status, { success: false, error: { code, message } });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    return res.end();
  }

  if (!url.pathname.startsWith("/api/")) {
    return fail(res, 404, "NOT_FOUND", "This server only has /api/ routes. Try /api/landing.");
  }

  if (req.method !== "GET") {
    return fail(res, 405, "METHOD_NOT_ALLOWED", `${req.method} is not allowed here. Use GET.`);
  }

  // GET /api/landing?featured=3
  if (url.pathname === "/api/landing") {
    const raw = url.searchParams.get("featured");
    let count = 3;

    if (raw !== null) {
      count = Number(raw);
      if (!Number.isInteger(count) || count < 1 || count > 6) {
        return fail(res, 400, "INVALID_PARAMETER", "featured must be a whole number from 1 to 6.");
      }
    }

    return ok(res, buildLanding(count));
  }

  // GET /api/events
  if (url.pathname === "/api/events") {
    return ok(res, { count: events.length, items: sortByDate(events).map(toEventSummary) });
  }

  // GET /api/events/:id
  const match = url.pathname.match(/^\/api\/events\/(\d+)$/);
  if (match) {
    const event = events.find((item) => item.id === Number(match[1]));
    return event
      ? ok(res, toEventSummary(event))
      : fail(res, 404, "EVENT_NOT_FOUND", `No event has the id ${match[1]}.`);
  }

  return fail(res, 404, "NOT_FOUND", `No route for ${url.pathname}.`);
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Eventify API running at http://localhost:${PORT}`);
    console.log(`Landing page:  http://localhost:${PORT}/api/landing`);
  });
}

module.exports = { server, buildLanding };
