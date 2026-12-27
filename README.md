# Express Book Review — IBM coursework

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

`final_project/index.js` starts the API and registers the routers. Test with disposable local accounts: search by ISBN or author, sign in, add a review, edit and delete it, and verify rejection without a session. The package test script is a placeholder; there is no verified automated suite here. In-memory data and course authentication are not intended for production.

Apache-2.0; see [LICENSE](LICENSE).
