# Express Book Review — IBM Coursework

> **Backend API practice using a small in-memory book catalogue.**

`Node.js · Express · Express Session · JavaScript`

- Public lookups by ISBN, title and author.
- Registration and sign-in flow for review submissions.
- Authenticated create/update/delete review routes in the coursework router.

**Identity:** API-only coursework; no separate visual brand or front-end assets in this repository.

**Scope:** Learning exercise with in-memory data and local integration tests; not a production service. Original coursework attribution and license preserved.

[Starter application](final_project/index.js) · [API routes](final_project/router/) · [License](LICENSE)

---

## Project documentation

A Node.js and Express book catalog exercise with public lookups and registered-user reviews. The application is under `final_project/` and uses in-memory sample data.

## Local setup

```bash
cd final_project
npm install
npm start
```

Base URL: http://localhost:5000.

## API quick reference

| Method | Route |
| --- | --- |
| GET | / |
| GET | /isbn/:isbn |
| GET | /author/:author |
| GET | /title/:title |
| GET | /review/:isbn |
| POST | /register |
| POST | /customer/login |
| PUT / DELETE | /customer/auth/review/:isbn |

`final_project/index.js` starts the API and registers the routers. Test with disposable local accounts: search by ISBN or author, sign in, add a review, edit and delete it, and verify rejection without a session. Run `npm test` from `final_project/` to start an isolated local server and check the public API, authenticated reviews and malformed requests. Leave port 5000 free; the test refuses to use an existing service. In-memory data and course authentication are not intended for production.

Apache-2.0; see [LICENSE](LICENSE).
