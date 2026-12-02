# Eventify Landing Page API

A small REST API that returns everything the home page shows, as JSON: hero text, search settings, statistics, featured events, About, Contact and footer.

**Base URL (local):** `http://localhost:3000`
**Format:** JSON (UTF-8) · **Auth:** none · **Method:** GET only · **Version:** 1.0.0

## Run it

```
node api/server.js
```

Needs Node 18 or newer. There is nothing to install. The events come from `js/data.js`, the same file the website uses. To use another port: `PORT=4000 node api/server.js`.

## Endpoints

| Method | URL | What it returns |
| --- | --- | --- |
| GET | `/api/landing` | The whole landing page (main endpoint) |
| GET | `/api/landing?featured=N` | Same, with N featured events (1 to 6, default 3) |
| GET | `/api/events` | All events, soonest first |
| GET | `/api/events/:id` | One event |

## Example request

```
GET /api/landing?featured=3
```

```
curl http://localhost:3000/api/landing
```

## Example response (200 OK, shortened)

The full response is in `api/sample-response.json`.

```json
{
  "success": true,
  "data": {
    "site": {
      "name": "Eventify",
      "tagline": "Event discovery, registration, and management"
    },
    "navigation": [
      {
        "label": "Home",
        "href": "index.html"
      },
      {
        "label": "Events",
        "href": "events.html"
      },
      {
        "...": "4 more links"
      }
    ],
    "hero": {
      "title": "Find events you'll love. Manage the ones you host.",
      "subtitle": "Browse upcoming events, register in seconds, or create and manage your own as an organizer.",
      "search": {
        "action": "events.html",
        "method": "GET",
        "queryParameter": "q",
        "placeholder": "Search by event title or location",
        "buttonLabel": "Search Events"
      }
    },
    "stats": {
      "totalEvents": 10,
      "upcomingEvents": 8,
      "freeEvents": 2,
      "categories": [
        {
          "name": "Art",
          "count": 1
        },
        {
          "name": "Business",
          "count": 2
        },
        {
          "...": "more categories"
        }
      ]
    },
    "featuredEvents": {
      "heading": "Featured Events",
      "viewAll": {
        "label": "View all events",
        "href": "events.html"
      },
      "count": 1,
      "items": [
        {
          "id": 2,
          "title": "Dhaka Music Festival",
          "category": "Music",
          "date": "2026-11-25",
          "location": "Dhaka",
          "price": 800,
          "priceLabel": "৳800",
          "image": "images/events/music.svg",
          "description": "An evening of live music from local bands and solo artists, with food stalls on site.",
          "capacity": 200,
          "ticketsLeft": 200,
          "availability": "available",
          "links": {
            "details": "event-details.html?id=2",
            "register": "register.html?id=2"
          }
        }
      ]
    },
    "about": {
      "heading": "About Eventify",
      "text": "Eventify is a simple platform that connects people with events. Attendees can search, filter, and register. Organizers can create events, update details, and see who has signed up.",
      "points": [
        {
          "audience": "For attendees",
          "text": "browse, search, and register for events."
        },
        {
          "audience": "For organizers",
          "text": "create, edit, and delete events."
        },
        {
          "audience": "Demo project",
          "text": "sample data only, no real payments or emails."
        }
      ]
    },
    "contact": {
      "heading": "Contact",
      "message": "Questions about Eventify?",
      "email": "hello@eventify.example"
    },
    "footer": {
      "copyright": "© 2026 Eventify. A front-end demo project.",
      "links": [
        {
          "label": "Home",
          "href": "index.html"
        },
        {
          "label": "Events",
          "href": "events.html"
        },
        {
          "label": "Dashboard",
          "href": "dashboard.html"
        }
      ]
    }
  },
  "meta": {
    "generatedAt": "2026-11-25T04:40:30.694Z",
    "version": "1.0.0"
  }
}
```

## Response fields

| Field | Meaning |
| --- | --- |
| `success` | `true` when the request worked |
| `data.site` | Site name and tagline |
| `data.navigation` | Menu links (`label`, `href`) |
| `data.hero` | Headline, subtitle and the search form settings (the search sends `?q=` to `events.html`) |
| `data.stats` | Total, upcoming and free event counts, and events per category |
| `data.featuredEvents.items` | The soonest upcoming events. If none are upcoming, it falls back to all events, like the website |
| `items[].availability` | `available`, `few-left` or `sold-out` |
| `items[].ticketsLeft` | Capacity minus tickets sold. This demo API stores no registrations, so it equals capacity |
| `items[].links` | Pages for details and registration |
| `data.about`, `data.contact`, `data.footer` | Text and links for those sections |
| `meta` | `generatedAt` (time of the response) and `version` |

## Errors

Every error has the same shape:

```json
{
  "success": false,
  "error": { "code": "INVALID_PARAMETER", "message": "featured must be a whole number from 1 to 6." }
}
```

| Status | Code | When |
| --- | --- | --- |
| 400 | `INVALID_PARAMETER` | `featured` is not a whole number from 1 to 6 |
| 404 | `EVENT_NOT_FOUND` | No event has that id |
| 404 | `NOT_FOUND` | Unknown route |
| 405 | `METHOD_NOT_ALLOWED` | Anything other than GET |

## Notes

- The featured events depend on today's date, so the sample response changes as events pass.
- The website itself still reads events from the browser's `localStorage`. This API is a separate server that could replace it later.
- Events added on the dashboard are not visible to this API, because they live in the browser, not on the server.
